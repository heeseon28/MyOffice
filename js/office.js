import { initPage, el, toast, ddayText } from './common.js';
import { chartEl, validChart } from './chart.js';
import { t, tx } from './i18n.js';
import { load, save, uid, progress, THEMES } from './store.js';
import { advisorSVG, propSVG, FLOOR } from './sprites.js';
import { rank } from './engine/tfidf.js';
import { forecast, dayNum, fromDayNum } from './engine/regression.js';
import { transition } from './engine/fsm.js';
import { LRUCache, withRetry } from './engine/net.js';
import { astar } from './engine/astar.js';
import { planOrder, parseTask, packDay, hhmm } from './engine/tasks.js';

const id = new URLSearchParams(location.search).get('id');
const offices = load();
const office = offices.find((o) => o.id === id);
const body = document.getElementById('panel-body');
const today = () => new Date().toLocaleDateString('en-CA');

const TOP_NOTES = 3; // cabinet notes sent to the AI per question
const cache = new LRUCache(20);
const undoStack = [];

let tab = 'advisor';
let mood = 'idle'; // advisor FSM state
let moodTimer;
let lastError = null; // i18n key of the last AI error, if any
let draft = ''; // unsent chat text, kept across re-renders
let freeMin = 120;
let bubbleNote = null; // a specific line for the next celebration, e.g. what to do next
let startAt = null; // today's plan start, minutes after midnight; null = now rounded up to :00/:30

function persist() {
  save(offices);
  renderHud();
}

// ---------- Advisor state machine ----------
function paintMood() {
  document.querySelector('.obj-advisor').dataset.state = mood;
  const next = mood === 'idle' && planOrder(office, today()).order[0];
  document.getElementById('bubble').textContent =
    mood === 'celebrate' && bubbleNote ? bubbleNote : next ? t('fsm.idleNext', { task: tx(next.text) }) : t(`fsm.${mood}`);
}

function send(event) {
  mood = transition(mood, event);
  paintMood();
  clearTimeout(moodTimer);
  if (mood === 'talking' || mood === 'celebrate') moodTimer = setTimeout(() => send('DONE'), 3500);
}

// One place for checking a task off, used by the row checkbox, the next-task card and the briefing.
function setDone(task, done) {
  const item = office.todos.find((x) => x.id === task.id) ?? task; // planOrder hands out copies
  const day = today();
  item.done = done;
  if (done) {
    item.doneAt = day; // feeds the finish forecast
    const next = planOrder(office, day).order[0];
    bubbleNote = next ? t('fsm.doneNext', { done: tx(item.text), next: tx(next.text) }) : t('brief.allDone');
    send('CHEER');
  } else delete item.doneAt;
  persist();
  renderPanel();
}

const iconBtn = (icon, label, onclick, extra = {}) =>
  el('button', { type: 'button', className: 'mini-btn icon', textContent: icon, ariaLabel: label, title: label, onclick, ...extra });

// ---------- Undo (a stack of restore functions) ----------
function removeWithUndo(list, i) {
  const [item] = list.splice(i, 1);
  undoStack.push(() => list.splice(Math.min(i, list.length), 0, item));
  persist();
  renderPanel();
  toast(t('undo.deleted'), { label: t('undo.undo'), onClick: undo });
}

function undo() {
  const restore = undoStack.pop();
  if (!restore) return;
  restore();
  persist();
  renderPanel();
  toast(t('undo.restored'));
}

// ---------- Walking character (A*) ----------
const COLS = FLOOR.grid[0].length;
const ROWS = FLOOR.grid.length;
let pos = FLOOR.start;
let walkRun = 0;

function placeWalker([x, y]) {
  const w = document.getElementById('walker');
  w.style.left = `${((x + 0.5) * 100) / COLS}%`;
  w.style.top = `${66 + ((y + 0.5) * 34) / ROWS}%`; // the floor is the bottom 34% of the scene
}

function walkTo(name) {
  const goal = FLOOR.spots[name];
  const path = goal && astar(FLOOR.grid, pos, goal).path;
  if (!path) return;
  const w = document.getElementById('walker');
  const run = ++walkRun;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pos = goal;
    placeWalker(goal);
    return;
  }
  w.classList.add('walking');
  path.slice(1).forEach((p, i) =>
    setTimeout(() => {
      if (run !== walkRun) return; // a newer walk started
      if (p[0] !== pos[0]) w.classList.toggle('flip', p[0] < pos[0]);
      pos = p;
      placeWalker(p);
      if (i === path.length - 2) w.classList.remove('walking');
    }, i * 120)
  );
}

// ---------- Context sent to the AI ----------
function context(question) {
  const day = today();
  const notes = office.cabinet.map(tx);
  // Bilingual sample notes are searched in both languages, so an English question still finds a Korean-UI note.
  const searchable = office.cabinet.map((n) => (n && typeof n === 'object' ? `${n.ko} ${n.en}` : n));
  const plan = planOrder(office, day);
  const fc = forecast(office.todos, day);
  const insights = [
    plan.order.length && `Recommended task order (dependencies first, then importance x urgency): ${plan.order.map((x) => tx(x.text)).join(' -> ')}`,
    fc?.finish && `Finish forecast (linear regression on completed tasks): about ${fc.perDay.toFixed(2)} tasks per day, all done around ${fc.finish}`,
  ]
    .filter(Boolean)
    .join('\n');
  return {
    name: tx(office.name),
    advisor: tx(office.advisor.name),
    goal: tx(office.goal),
    deadline: office.deadline,
    preferences: tx(office.preferences),
    todos: office.todos.map((x) => ({ text: tx(x.text), done: x.done, due: x.due })),
    whiteboard: office.whiteboard.map(tx),
    cabinet: rank(question, searchable) // only the notes closest to the question (TF-IDF + cosine KNN)
      .slice(0, TOP_NOTES)
      .map((r) => notes[r.index]),
    insights,
  };
}

function renderScene() {
  const theme = THEMES[office.theme] ?? THEMES.peach;
  document.getElementById('scene').style.setProperty('--wall', theme.wall);
  document.querySelectorAll('[data-sprite]').forEach((s) => (s.innerHTML = propSVG(s.dataset.sprite)));
  document.getElementById('advisor-svg').innerHTML = advisorSVG(office.advisor.hair, theme.door);
  document.querySelector('#walker .obj-svg').innerHTML = advisorSVG('#3b2a20', '#4caf50');
  placeWalker(pos);
  paintMood();
}

function renderHud() {
  document.getElementById('office-name').textContent = tx(office.name);
  document.getElementById('advisor-name').textContent = tx(office.advisor.name);
  document.getElementById('back-link').ariaLabel = t('office.backLabel');
  document.title = `${tx(office.name)} · MyOffice`;
  document.getElementById('dday').textContent = ddayText(office.deadline) || t('office.noDeadline');
  const pct = progress(office);
  document.getElementById('hud-bar').style.width = `${pct}%`;
  document.getElementById('hud-pct').textContent = `${pct}%`;
  const bar = document.getElementById('hud-progress');
  bar.ariaLabel = t('office.progress');
  bar.ariaValueNow = pct;
  // Scene objects double as status: open tasks on the desk, notes in the cabinet, pins on the board.
  const counts = { memo: office.todos.filter((x) => !x.done).length, cabinet: office.cabinet.length, whiteboard: office.whiteboard.length };
  document.querySelectorAll('.obj').forEach((o) => {
    o.ariaLabel = o.dataset.tab === 'advisor' ? `${tx(office.advisor.name)} · ${t('tab.advisor')}` : t(`tab.${o.dataset.tab}`);
    if (o.dataset.tab in counts) {
      o.dataset.count = counts[o.dataset.tab] || '';
      o.title = t(`count.${o.dataset.tab}`, { n: counts[o.dataset.tab] }); // explains the red badge on hover
    }
  });
}

function renderPanel() {
  document.querySelectorAll('[role=tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
  document.querySelectorAll('.obj').forEach((o) => o.classList.toggle('active', o.dataset.tab === tab));
  document.getElementById('office-layout').dataset.tab = tab;
  body.replaceChildren();
  ({ advisor: renderAdvisor, memo: renderMemo, whiteboard: renderWhiteboard, cabinet: renderCabinet })[tab]();
}

// ---------- Advisor (AI chat) ----------
// The advisor speaks first: what to do next (with a one-tap ✓), what is late, and the forecast. Computed locally.
function briefing() {
  const day = today();
  const next = planOrder(office, day).order[0];
  const open = office.todos.filter((x) => !x.done);
  const overdue = open.filter((x) => x.due && x.due < day);
  const fc = office.deadline && open.length ? forecast(office.todos, day) : null;
  const diff = fc?.finish ? dayNum(office.deadline) - dayNum(fc.finish) : null;
  const card = el('div', { className: 'brief', title: t('chat.knows', { goal: tx(office.goal) || '—', prefs: tx(office.preferences) || '—' }) });
  if (next) card.append(el('div', { className: 'brief-next' }, el('span', { textContent: t('brief.next', { task: tx(next.text) }) }), iconBtn('✓', t('memo.markDone'), () => setDone(next, true))));
  const lines = [
    overdue.length && t('brief.overdue', { n: overdue.length, names: overdue.map((x) => tx(x.text)).join(', ') }),
    diff !== null && (diff > 0 ? t('wb.fcEarly', { n: diff }) : diff < 0 ? t('wb.fcLate', { n: -diff }) : t('wb.fcOnDay')),
    !office.todos.length ? t('brief.empty') : !open.length && t('brief.allDone'),
  ].filter(Boolean);
  if (lines.length) card.append(el('div', { className: 'brief-text', textContent: lines.join('\n') }));
  return card;
}

function renderAdvisor() {
  const thinking = mood === 'thinking';
  body.append(briefing());
  const log = el('div', { className: 'chat-log' });
  office.chat.forEach((m) => {
    const bubble = el('div', { className: `msg ${m.role}` }, el('div', { textContent: tx(m.content) }));
    // The model charts from memory, not live data, so every AI chart carries a short caveat.
    if (validChart(m.chart)) bubble.insertBefore(el('figure', { className: 'ai-chart' }, chartEl(m.chart), el('figcaption', { textContent: t('chat.chartNote') })), bubble.firstChild.nextSibling);
    if (m.role === 'assistant' && tx(m.content)) {
      const text = tx(m.content);
      const pinned = office.whiteboard.some((p) => tx(p) === text);
      bubble.append(
        iconBtn(
          pinned ? '📌✓' : '📌',
          t('chat.pin'),
          () => {
            office.whiteboard.push(text);
            persist();
            renderPanel();
            toast(t('chat.pinned'));
          },
          { className: 'mini-btn icon pin', disabled: pinned }
        )
      );
    }
    log.append(bubble);
  });
  if (thinking) log.append(el('div', { className: 'msg assistant typing', textContent: t('chat.thinking') }));
  if (lastError) {
    log.append(
      el(
        'div',
        { className: 'msg error' },
        el('span', { textContent: t(lastError) }),
        iconBtn('↻', t('chat.retry'), ask)
      )
    );
  }

  const input = el('input', {
    name: 'q',
    placeholder: t('chat.placeholder', { name: tx(office.advisor.name) }),
    maxLength: 1000,
    autocomplete: 'off',
    value: draft,
  });
  input.oninput = () => (draft = input.value);
  input.ariaLabel = t('chat.placeholder', { name: tx(office.advisor.name) });
  const form = el('form', { className: 'chat-form' }, input, el('button', { className: 'btn btn-small', textContent: '➤', ariaLabel: t('chat.send'), title: t('chat.send'), disabled: thinking }));
  const submit = (q) => {
    if (!q || mood === 'thinking') return;
    draft = '';
    office.chat.push({ role: 'user', content: q });
    persist();
    ask();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    submit(input.value.trim());
  };
  const dock = el('div', { className: 'dock' });
  // One-click questions: the AI's own follow-ups after an answer, otherwise fixed starters (one always asks for a chart).
  const last = office.chat.at(-1);
  const starters = last?.role === 'assistant' && Array.isArray(last.next) && last.next.length ? last.next.map(String) : ['chat.s1', 'chat.s2', 'chat.s4'].map((k) => t(k));
  dock.append(el('div', { className: 'starters' }, ...starters.map((q) => el('button', { type: 'button', className: 'mini-btn', textContent: q, disabled: thinking, onclick: () => submit(q) }))));
  dock.append(form);
  if (office.chat.length > 1) {
    dock.append(
      iconBtn(
        '🗑',
        t('chat.clear'),
        () => {
          if (!confirm(t('chat.confirmClear'))) return;
          office.chat = [];
          lastError = null;
          persist();
          renderPanel();
        },
        { className: 'mini-btn icon subtle clear-chat', disabled: thinking }
      )
    );
  }
  body.append(log, dock);
  log.scrollTop = log.scrollHeight;
}

async function ask() {
  send('ASK');
  lastError = null;
  renderPanel();
  const messages = office.chat
    .slice(-12)
    .map((m) => ({ role: m.role, content: (tx(m.content) + (m.chart ? `\nCHART: ${JSON.stringify(m.chart)}` : '')).trim() }))
    .filter((m) => m.content);
  const payload = { office: context(messages.at(-1).content), today: today(), messages };
  const key = JSON.stringify(payload);
  try {
    let reply = cache.get(key);
    if (!reply) {
      reply = await withRetry(
        async () => {
          const res = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          const data = await res.json().catch(() => ({}));
          if (res.ok && (data.reply || data.chart)) return { content: data.reply || '', chart: data.chart || null, next: Array.isArray(data.next) ? data.next.slice(0, 3) : [] };
          const err = new Error(res.status === 429 ? 'err.rate' : 'err.ai');
          err.retry = res.status === 429 || res.status >= 502; // bad input or missing key will not fix itself
          throw err;
        },
        { shouldRetry: (err) => err.retry !== false }
      );
      cache.set(key, reply);
    }
    office.chat.push({ role: 'assistant', ...reply });
    persist();
    send('REPLY');
  } catch (err) {
    lastError = err.message === 'err.rate' ? 'err.rate' : 'err.ai';
    send('FAIL');
  }
  if (tab === 'advisor') renderPanel();
}

// ---------- Desk memo (to-do + next task) ----------
// A task written back in quick-add syntax, so editing uses the same rules as adding.
function toSyntax(item, numOf) {
  return [
    tx(item.text),
    item.importance !== 2 && `!${item.importance}`,
    item.due && `@${item.due.slice(5)}`,
    item.est !== 30 && `~${item.est}m`,
    ...item.deps.filter((d) => numOf.has(d)).map((d) => `#${numOf.get(d)}`),
  ]
    .filter(Boolean)
    .join(' ');
}

function taskRow(item, i, { day, next, numOf, openIds, rankOf }) {
  const openDep = item.deps.find((d) => openIds.has(d));
  const box = el('input', {
    type: 'checkbox',
    checked: item.done,
    ariaLabel: tx(item.text),
    onchange: () => {
      // 🔒 means finish the other task first: say so instead of silently ignoring the click
      if (box.checked && openDep) {
        box.checked = false;
        return toast(t('memo.blocked', { n: numOf.get(openDep) }));
      }
      setDone(item, box.checked);
    },
  });
  // Only what is unusual gets a chip: defaults (importance 2, 30 min) stay quiet.
  const soon = item.due && dayNum(item.due) - dayNum(day) <= 1;
  const chips = item.done
    ? []
    : [
        item.importance === 3 && { text: '★', cls: 'chip hot', title: t('memo.important') },
        item.due && { text: item.due.slice(5).replace('-', '/'), cls: soon ? 'chip soon' : 'chip' },
        item.est !== 30 && { text: `${item.est}m` },
        openDep && { text: `🔒 #${numOf.get(openDep)}`, title: t('memo.blocked', { n: numOf.get(openDep) }) },
      ]
        .filter(Boolean)
        .map((c) => el('span', { className: c.cls ?? 'chip', textContent: c.text, title: c.title ?? '' }));

  const text = el('button', { type: 'button', className: 'todo-text', textContent: tx(item.text), title: t('memo.edit') });
  const main = el('span', { className: 'todo-main' }, text, chips.length ? el('span', { className: 'chips' }, ...chips) : '');
  text.onclick = () => {
    const edit = el('input', { className: 'todo-edit', value: toSyntax(item, numOf), maxLength: 300, ariaLabel: t('memo.edit') });
    let closed = false;
    const finish = (save) => {
      if (closed) return;
      closed = true;
      const parsed = save && parseTask(edit.value, office.todos, day);
      if (parsed?.text) {
        parsed.deps = parsed.deps.filter((d) => d !== item.id);
        delete item.due; // a removed @date token means no due date
        Object.assign(item, parsed);
        persist();
      }
      renderPanel();
    };
    edit.onkeydown = (e) => {
      if (e.key === 'Enter') finish(true);
      if (e.key === 'Escape') finish(false);
    };
    edit.onblur = () => finish(true);
    main.replaceChildren(edit);
    edit.focus();
  };
  return el(
    'li',
    { className: [item.done && 'done', item.id === next?.id && 'next'].filter(Boolean).join(' ') },
    el('span', { className: 'num', textContent: `#${i + 1}`, title: rankOf.has(item.id) ? `${t('memo.next').replace('▶ ', '')}: ${rankOf.get(item.id)}` : '' }),
    box,
    main,
    el('button', { type: 'button', className: 'mini-btn subtle del', textContent: '✕', ariaLabel: t('memo.delete'), onclick: () => removeWithUndo(office.todos, i) })
  );
}

function renderMemo() {
  const day = today();
  const plan = planOrder(office, day);
  const ctx = {
    day,
    next: plan.order[0],
    numOf: new Map(office.todos.map((x, i) => [x.id, i + 1])),
    openIds: new Set(office.todos.filter((x) => !x.done).map((x) => x.id)),
    rankOf: new Map(plan.order.map((x, i) => [x.id, i + 1])),
  };

  if (ctx.next) body.append(el('div', { className: 'next-card' }, el('strong', { textContent: t('memo.next') }), el('span', { textContent: tx(ctx.next.text) }), iconBtn('✓', t('memo.markDone'), () => setDone(ctx.next, true))));
  else if (office.todos.length && !ctx.openIds.size) body.append(el('div', { className: 'next-card', textContent: t('memo.allDone') }));
  if (plan.cyclic.length) {
    body.append(el('p', { className: 'warn', textContent: t('memo.cycle', { names: plan.cyclic.map((x) => tx(x.text)).join(', ') }) }));
  }

  const open = el('ul', { className: 'todo-list' });
  const done = el('ul', { className: 'todo-list' });
  office.todos.forEach((item, i) => (item.done ? done : open).append(taskRow(item, i, ctx)));
  if (!office.todos.length) open.append(el('li', { className: 'empty', textContent: t('memo.empty') }));
  body.append(open);
  if (done.children.length) {
    body.append(el('details', { className: 'done-group' }, el('summary', { textContent: t('memo.doneGroup', { n: done.children.length }) }), done));
  }
  body.append(
    el(
      'div',
      { className: 'dock' },
      addForm('memo.placeholder', 'memo.add', (text) => {
        const task = parseTask(text, office.todos, today());
        if (!task.text) return false;
        office.todos.push({ id: uid(), done: false, ...task });
      }),
      quickInsert()
    )
  );
}

// Icon buttons that type the quick-add syntax for you, so nobody has to learn it.
function quickInsert() {
  const tomorrow = fromDayNum(dayNum(today()) + 1).slice(5);
  const put = (token) => () => {
    const input = body.querySelector('.add-form input');
    input.value = `${input.value.trimEnd()} ${token}`.trimStart();
    input.focus();
  };
  return el(
    'div',
    { className: 'quick', title: t('memo.syntax') },
    iconBtn(`★ ${t('memo.qImpShort')}`, t('memo.qImp'), put('!3')),
    iconBtn(`📅 ${t('memo.qDueShort')}`, t('memo.qDue'), put(`@${tomorrow}`)),
    iconBtn(`⏱ ${t('memo.qEstShort')}`, t('memo.qEst'), put('~60m'))
  );
}

// ---------- Whiteboard (forecast, today's plan, pinned answers) ----------
function forecastBox(day) {
  if (!office.todos.some((x) => !x.done)) return '';
  const fc = forecast(office.todos, day);
  const box = el('section', { className: 'wb-box' }, el('h3', { textContent: t('wb.forecast') }));
  if (!fc?.finish) {
    box.append(el('p', { className: 'empty', textContent: t(fc?.line ? 'wb.fcStall' : 'wb.fcNeed') }));
    return box;
  }
  const pace = (fc.perDay * 7).toFixed(1);
  const d0 = dayNum(fc.start);
  if (fc.points.length >= 2) box.append(chartEl({ type: 'line', title: t('wb.fcChart'), unit: '', labels: fc.points.map(([x]) => fromDayNum(d0 + x).slice(5)), values: fc.points.map(([, y]) => y) }));
  if (office.deadline) {
    const diff = dayNum(office.deadline) - dayNum(fc.finish);
    const msg = diff > 0 ? t('wb.fcEarly', { n: diff }) : diff < 0 ? t('wb.fcLate', { n: -diff }) : t('wb.fcOnDay');
    box.append(el('p', { className: `verdict ${diff < 0 ? 'late' : 'ok'}`, textContent: msg }));
    box.append(el('p', { className: 'sub', textContent: t('wb.fcDetail', { date: fc.finish, deadline: office.deadline, pace }) }));
  } else box.append(el('p', { className: 'sub', textContent: t('wb.fcDetailNoDl', { date: fc.finish, pace }) }));
  return box;
}

const FREE_CHOICES = [30, 60, 90, 120, 180, 240];

function scheduleBox(day) {
  const now = new Date();
  const soonest = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 30) * 30;
  const tomorrow = startAt === null && soonest > 22 * 60; // too late tonight: plan tomorrow morning
  startAt ??= tomorrow ? 9 * 60 : soonest;
  const list = el('ol', { className: 'sched' });
  const draw = () => {
    // Same order as "Next task" (priority), cut off at midnight.
    const { blocks, later } = packDay(planOrder(office, day).order, startAt, Math.min(freeMin, 24 * 60 - startAt));
    list.replaceChildren(
      ...blocks.map((b) =>
        el('li', {}, el('span', { className: 'time', textContent: `${hhmm(b.start)}–${hhmm(b.end)}` }), el('span', { textContent: `${tx(b.task.text)}${b.partial ? ` ${t('wb.partial')}` : ''}` }))
      )
    );
    if (!blocks.length) list.append(el('li', { className: 'empty', textContent: t('wb.noTasks') }));
    if (later.length) list.append(el('li', { className: 'empty', textContent: t('wb.later', { names: later.map((x) => tx(x.text)).join(', ') }) }));
  };
  const start = el('input', { type: 'time', value: hhmm(startAt), step: 900, ariaLabel: t('wb.from') });
  start.onchange = () => {
    const [h, m] = start.value.split(':').map(Number);
    if (Number.isFinite(h) && Number.isFinite(m)) startAt = h * 60 + m;
    draw();
  };
  const free = el('select', { ariaLabel: t('wb.for') }, ...FREE_CHOICES.map((n) => el('option', { value: n, textContent: t('wb.minutes', { n }), selected: n === freeMin })));
  free.onchange = () => {
    freeMin = Number(free.value);
    draw();
  };
  draw();
  return el(
    'section',
    { className: 'wb-box' },
    el('h3', { textContent: t(tomorrow ? 'wb.scheduleTomorrow' : 'wb.schedule') }),
    el('div', { className: 'sched-inputs' }, '⏰', start, '⏳', free),
    list
  );
}

function renderWhiteboard() {
  const day = today();
  const list = el('div', { className: 'wb-list' });
  office.whiteboard.forEach((plan, i) =>
    list.append(
      el(
        'div',
        { className: 'wb-note' },
        el('div', { textContent: tx(plan) }),
        el('button', { type: 'button', className: 'mini-btn subtle del', textContent: '✕', ariaLabel: t('memo.delete'), onclick: () => removeWithUndo(office.whiteboard, i) })
      )
    )
  );
  if (!office.whiteboard.length) list.append(el('p', { className: 'empty', textContent: t('wb.empty') }));
  body.append(forecastBox(day), scheduleBox(day), el('section', { className: 'wb-box' }, el('h3', { textContent: t('wb.plans') }), list));
}

// ---------- Cabinet (notes & links; the closest ones are sent to the AI) ----------
function renderCabinet() {
  const list = el('ul', { className: 'cab-list' });
  office.cabinet.forEach((note, i) => {
    const text = tx(note);
    const content = /^https?:\/\/\S+$/.test(text)
      ? el('a', { href: text, target: '_blank', rel: 'noopener noreferrer', textContent: text })
      : el('span', { textContent: text });
    list.append(
      el(
        'li',
        {},
        content,
        el('button', { type: 'button', className: 'mini-btn subtle del', textContent: '✕', ariaLabel: t('memo.delete'), onclick: () => removeWithUndo(office.cabinet, i) })
      )
    );
  });
  if (!office.cabinet.length) list.append(el('li', { className: 'empty', textContent: t('cab.empty') }));
  body.append(list, el('div', { className: 'dock' }, addForm('cab.placeholder', 'cab.add', (text) => office.cabinet.push(text))));
}

// onAdd may return false to reject the input.
function addForm(phKey, btnKey, onAdd) {
  const input = el('input', { placeholder: t(phKey), maxLength: 300, ariaLabel: t(phKey) });
  const form = el('form', { className: 'add-form' }, input, el('button', { className: 'btn btn-small', textContent: '＋', ariaLabel: t(btnKey), title: t(btnKey) }));
  form.onsubmit = (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v || onAdd(v) === false) return;
    persist();
    renderPanel();
    body.querySelector('.add-form input')?.focus(); // keep typing the next one
  };
  return form;
}

function openTab(name) {
  tab = name;
  walkTo(name);
  renderPanel();
  // On narrow screens the panel is below the scene, so bring it into view.
  if (matchMedia('(max-width: 800px)').matches) body.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

if (!office) {
  initPage();
  document.getElementById('hud').hidden = true;
  document.getElementById('office-layout').hidden = true;
  document.getElementById('not-found').hidden = false;
} else {
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => openTab(b.dataset.tab)));
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.target.closest('input, textarea')) {
      e.preventDefault();
      undo();
    }
  });
  initPage(() => {
    renderHud();
    renderPanel();
    paintMood();
  });
  const wanted = new URLSearchParams(location.search).get('tab'); // links from the Engine Room
  if (['advisor', 'memo', 'whiteboard', 'cabinet'].includes(wanted)) tab = wanted;
  renderScene();
  renderHud();
  renderPanel();
  if (wanted) walkTo(tab);
}
