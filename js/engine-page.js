// Engine Room: each concept used inside MyOffice, run live on the selected office's data.
import { initPage, el } from './common.js';
import { t, tx } from './i18n.js';
import { load } from './store.js';
import { advisorSVG, hairFor, FLOOR } from './sprites.js';
import { rank } from './engine/tfidf.js';
import { forecast, dayNum } from './engine/regression.js';
import { Heap } from './engine/heap.js';
import { ADVISOR_FSM, transition } from './engine/fsm.js';
import { LRUCache, backoffDelay } from './engine/net.js';
import { astar } from './engine/astar.js';
import { fnv1a } from './engine/hash.js';
import { planOrder, priorityScore, packDay, hhmm } from './engine/tasks.js';

const offices = load();
const pick = document.getElementById('office-pick');
const today = new Date().toLocaleDateString('en-CA');
let office = offices.find((o) => o.id === new URLSearchParams(location.search).get('id')) ?? offices[0];

// Demo state that survives re-rendering (language switch).
let ragQuery = null;
let fsmState = 'idle';
let fsmMsg = '';
const lru = new LRUCache(3);
let lruMsg = '';
let astarTarget = 'whiteboard';
let hashName = null;

const SVG_NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...children) => {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  node.append(...children);
  return node;
};
const fmt = (n) => (Math.round(n * 100) / 100).toString();

function section(key, ...content) {
  return el(
    'section',
    { className: 'win' },
    el('h2', { className: 'win-title', textContent: t(`e.${key}.title`) }),
    el(
      'div',
      { className: 'win-body engine-body' },
      el('p', { className: 'meta' }, el('b', { textContent: `${t('engine.where')} ` }), t(`e.${key}.where`)),
      el('p', { className: 'meta course' }, el('b', { textContent: `${t('engine.course')} ` }), t(`e.${key}.course`)),
      ...content
    )
  );
}

// ---------- TF-IDF retrieval ----------
function ragSection() {
  const notes = office.cabinet.map(tx);
  const searchable = office.cabinet.map((n) => (n && typeof n === 'object' ? `${n.ko} ${n.en}` : n));
  ragQuery ??= t('e.rag.example');
  const table = el('div', { className: 'rows' });
  const draw = () => {
    table.replaceChildren(
      ...rank(ragQuery, searchable).map((r, i) => {
        const score = el('span', { className: 'score', textContent: r.score.toFixed(3) });
        score.style.setProperty('--w', `${Math.round(r.score * 100)}%`);
        return el(
          'div',
          { className: `row${i < 3 ? ' hot' : ''}` },
          el('span', { className: 'cell-main', textContent: notes[r.index] }),
          score,
          el('span', { className: 'tag', textContent: i < 3 ? t('e.rag.sent') : '' })
        );
      })
    );
    if (!notes.length) table.append(el('p', { className: 'empty', textContent: t('cab.empty') }));
  };
  const input = el('input', { value: ragQuery, ariaLabel: t('e.rag.query') });
  input.oninput = () => {
    ragQuery = input.value;
    draw();
  };
  draw();
  return section('rag', el('label', { className: 'inline' }, t('e.rag.query'), input), table);
}

// ---------- Linear regression forecast ----------
function regSection() {
  const fc = forecast(office.todos, today);
  if (!fc?.line) return section('reg', el('p', { className: 'empty', textContent: t('wb.fcNeed') }));
  const W = 520;
  const H = 230;
  const L = 40;
  const B = 34;
  const T = 14;
  const R = 16;
  const start = dayNum(fc.start);
  const deadlineX = office.deadline ? dayNum(office.deadline) - start : null;
  const finishX = fc.finish ? dayNum(fc.finish) - start : null;
  const xMax = Math.max(...fc.points.map(([x]) => x), finishX ?? 0, deadlineX ?? 0, 1) + 1;
  const yMax = fc.total;
  const sx = (x) => L + (x / xMax) * (W - L - R);
  const sy = (y) => H - B - (y / yMax) * (H - B - T);
  const lineEnd = finishX ?? xMax;
  const chart = svg(
    'svg',
    { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': t('e.reg.title') },
    svg('line', { x1: L, y1: H - B, x2: W - R, y2: H - B, class: 'axis' }),
    svg('line', { x1: L, y1: T, x2: L, y2: H - B, class: 'axis' }),
    svg('line', { x1: L, y1: sy(yMax), x2: W - R, y2: sy(yMax), class: 'guide' }),
    svg('text', { x: L + 6, y: sy(yMax) - 5, class: 'label' }, t('e.reg.total', { n: yMax })),
    svg('line', { x1: sx(0), y1: sy(fc.line.intercept), x2: sx(lineEnd), y2: sy(fc.line.intercept + fc.line.slope * lineEnd), class: 'fit' }),
    svg('text', { x: L, y: H - 8, class: 'label' }, t('e.reg.axisX')),
    svg('text', { x: 4, y: T + 4, class: 'label' }, String(yMax)),
    svg('text', { x: 4, y: H - B, class: 'label' }, '0')
  );
  if (deadlineX !== null && deadlineX >= 0) {
    chart.append(
      svg('line', { x1: sx(deadlineX), y1: T, x2: sx(deadlineX), y2: H - B, class: 'guide deadline' }),
      svg('text', { x: sx(deadlineX) - 4, y: H - B - 6, 'text-anchor': 'end', class: 'label' }, t('e.reg.deadline'))
    );
  }
  fc.points.forEach(([x, y]) =>
    chart.append(svg('circle', { cx: sx(x), cy: sy(y), r: 5, class: 'pt' }, svg('title', {}, `${t('e.reg.axisX')} ${x} → ${t('e.reg.axisY')} ${y}`)))
  );
  const eq = `y = ${fmt(fc.line.intercept)} + ${fmt(fc.line.slope)}x`;
  const verdict = fc.finish ? t('wb.fcDate', { date: fc.finish, pace: fc.perDay.toFixed(2) }) : t('wb.fcStall');
  return section('reg', chart, el('p', { className: 'formula', textContent: `${eq}  ·  ${verdict}` }));
}

// ---------- Priority queue (binary heap) ----------
function heapSection() {
  const heap = new Heap((a, b) => a.score > b.score);
  office.todos.filter((x) => !x.done).forEach((x) => heap.push({ text: tx(x.text), score: priorityScore(x, office.deadline, today) }));
  const levels = [];
  heap.items.forEach((item, i) => {
    const level = Math.floor(Math.log2(i + 1));
    (levels[level] ??= []).push(item);
  });
  const tree = el(
    'div',
    { className: 'heap' },
    ...levels.map((items) => el('div', { className: 'heap-level' }, ...items.map((x) => el('span', { className: 'heap-node', title: x.text }, el('b', { textContent: fmt(x.score) }), ` ${x.text}`))))
  );
  if (!heap.size) tree.append(el('p', { className: 'empty', textContent: t('wb.noTasks') }));
  return section('heap', tree);
}

// ---------- Topological sort ----------
function topoSection() {
  const num = new Map(office.todos.map((x, i) => [x.id, i + 1]));
  const edges = office.todos.flatMap((x) => x.deps.filter((d) => num.has(d)).map((d) => `#${num.get(d)} ${tx(office.todos[num.get(d) - 1].text)}  →  #${num.get(x.id)} ${tx(x.text)}`));
  const plan = planOrder(office, today);
  return section(
    'topo',
    el('strong', { textContent: t('e.topo.edges') }),
    el('ul', { className: 'plain' }, ...(edges.length ? edges : [t('e.topo.none')]).map((e) => el('li', { textContent: e }))),
    el('strong', { textContent: t('e.topo.order') }),
    el('ol', { className: 'plain-ol' }, ...plan.order.map((x) => el('li', { textContent: tx(x.text) }))),
    plan.cyclic.length ? el('p', { className: 'warn', textContent: t('memo.cycle', { names: plan.cyclic.map((x) => tx(x.text)).join(', ') }) }) : ''
  );
}

// ---------- Finite state machine ----------
function fsmSection() {
  const events = [...new Set(Object.values(ADVISOR_FSM).flatMap(Object.keys))];
  const table = el(
    'table',
    { className: 'fsm' },
    el('tr', {}, el('th', { textContent: t('e.fsm.state') }), ...events.map((e) => el('th', { textContent: e }))),
    ...Object.entries(ADVISOR_FSM).map(([s, row]) =>
      el('tr', { className: s === fsmState ? 'current' : '' }, el('th', { textContent: s }), ...events.map((e) => el('td', { textContent: row[e] ?? '·' })))
    )
  );
  const buttons = el(
    'div',
    { className: 'btn-line' },
    ...events.map((e) =>
      el('button', {
        type: 'button',
        className: 'mini-btn',
        textContent: e,
        onclick: () => {
          const next = transition(fsmState, e);
          fsmMsg = next === fsmState && !ADVISOR_FSM[fsmState][e] ? t('e.fsm.ignored', { e, s: fsmState }) : `${fsmState} —${e}→ ${next}`;
          fsmState = next;
          render();
        },
      })
    )
  );
  const preview = el('span', { className: 'fsm-preview', textContent: t(`fsm.${fsmState}`) });
  return section('fsm', table, buttons, el('p', { className: 'formula' }, t('e.fsm.now', { s: fsmState }), ' · ', preview, fsmMsg ? ` · ${fsmMsg}` : ''));
}

// ---------- LRU cache + backoff ----------
function netSection() {
  const list = el('div', { className: 'lru' });
  const status = el('p', { className: 'formula', textContent: lruMsg });
  const draw = () => {
    list.replaceChildren(el('span', { className: 'muted', textContent: t('e.net.order') }), ...[...lru.map.keys()].reverse().map((k) => el('span', { className: 'heap-node', textContent: k })));
    status.textContent = lruMsg;
  };
  const input = el('input', { placeholder: t('e.net.key'), maxLength: 40 });
  const form = el('form', { className: 'add-form' }, input, el('button', { className: 'btn btn-small', textContent: t('e.net.access') }));
  form.onsubmit = (e) => {
    e.preventDefault();
    const k = input.value.trim();
    if (!k) return;
    if (lru.get(k) !== undefined) lruMsg = `"${k}" ${t('e.net.hit')}`;
    else {
      const evicted = lru.set(k, true);
      lruMsg = `"${k}" ${t('e.net.miss')}${evicted ? ` · ${t('e.net.evicted', { k: evicted })}` : ''}`;
    }
    input.value = '';
    draw();
  };
  draw();
  const waits = el(
    'ul',
    { className: 'plain' },
    ...[0, 1].map((i) => el('li', { textContent: `${t('e.net.attempt', { n: i + 1 })}: ${Math.round(backoffDelay(i, 800, () => 0))}–${Math.round(backoffDelay(i, 800, () => 1))} ms` }))
  );
  return section('net', form, list, status, waits);
}

// ---------- A* ----------
function astarSection() {
  const goal = FLOOR.spots[astarTarget];
  const { path, expanded } = astar(FLOOR.grid, FLOOR.start, goal);
  const onPath = new Set((path ?? []).map(([x, y]) => `${x},${y}`));
  const grid = el('div', { className: 'tiles' });
  grid.style.gridTemplateColumns = `repeat(${FLOOR.grid[0].length}, 1fr)`;
  FLOOR.grid.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const cls = c === '#' ? 'wall' : x === FLOOR.start[0] && y === FLOOR.start[1] ? 'start' : x === goal[0] && y === goal[1] ? 'goal' : onPath.has(`${x},${y}`) ? 'path' : '';
      grid.append(el('span', { className: `tile ${cls}` }));
    })
  );
  const select = el('select', { ariaLabel: t('e.astar.target') }, ...Object.keys(FLOOR.spots).map((k) => el('option', { value: k, textContent: t(`tab.${k}`), selected: k === astarTarget })));
  select.onchange = () => {
    astarTarget = select.value;
    render();
  };
  return section(
    'astar',
    el('label', { className: 'inline' }, t('e.astar.target'), select),
    grid,
    el('p', { className: 'formula', textContent: t('e.astar.result', { len: path ? path.length - 1 : '∞', n: expanded }) })
  );
}

// ---------- EDF ----------
function edfSection() {
  const { blocks, later } = packDay(planOrder(office, today, 'edf').order, 9 * 60, 180);
  return section(
    'edf',
    el(
      'ol',
      { className: 'sched' },
      ...blocks.map((b) =>
        el('li', {}, el('span', { className: 'time', textContent: `${hhmm(b.start)}–${hhmm(b.end)}` }), el('span', { textContent: `${tx(b.task.text)}${b.partial ? ` ${t('wb.partial')}` : ''}` }), el('span', { className: 'muted', textContent: b.task.due ? `📅 ${b.task.due.slice(5)}` : '' }))
      ),
      ...(blocks.length ? [] : [el('li', { className: 'empty', textContent: t('wb.noTasks') })]),
      ...(later.length ? [el('li', { className: 'empty', textContent: t('wb.later', { names: later.map((x) => tx(x.text)).join(', ') }) })] : [])
    )
  );
}

// ---------- FNV-1a ----------
function hashSection() {
  hashName ??= tx(office.name);
  const out = el('div', { className: 'hash-out' });
  const draw = () => {
    const h = fnv1a(hashName);
    const face = el('span', { className: 'obj-svg hash-face' });
    face.innerHTML = advisorSVG(hairFor(hashName), '#ff9a1f');
    out.replaceChildren(face, el('code', { textContent: `fnv1a = 0x${h.toString(16).padStart(8, '0')} = ${h}\n${h} mod 8 = ${h % 8}` }));
  };
  const input = el('input', { value: hashName, maxLength: 60, ariaLabel: t('e.hash.input') });
  input.oninput = () => {
    hashName = input.value;
    draw();
  };
  draw();
  return section('hash', el('label', { className: 'inline' }, t('e.hash.input'), input), out);
}

function render() {
  pick.replaceChildren(...offices.map((o) => el('option', { value: o.id, textContent: tx(o.name), selected: o === office })));
  document.getElementById('sections').replaceChildren(ragSection(), regSection(), heapSection(), topoSection(), edfSection(), fsmSection(), netSection(), astarSection(), hashSection());
}

pick.onchange = () => {
  office = offices.find((o) => o.id === pick.value);
  ragQuery = null;
  hashName = null;
  render();
};
initPage(() => {
  ragQuery = null;
  render();
});
render();
