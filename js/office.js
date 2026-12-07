import { initPage, el, toast, ddayText } from './common.js';
import { t, tx } from './i18n.js';
import { load, save, progress, THEMES } from './store.js';
import { advisorSVG, propSVG } from './sprites.js';

const id = new URLSearchParams(location.search).get('id');
const offices = load();
const office = offices.find((o) => o.id === id);
const body = document.getElementById('panel-body');

let tab = 'advisor';
let pending = false;
let lastError = null; // i18n key of the last AI error, if any

function persist() {
  save(offices);
  renderHud();
}

// Plain-text office context sent to the AI with every question.
function context() {
  return {
    name: tx(office.name),
    advisor: tx(office.advisor.name),
    goal: tx(office.goal),
    deadline: office.deadline,
    preferences: tx(office.preferences),
    todos: office.todos.map((x) => ({ text: tx(x.text), done: x.done })),
    whiteboard: office.whiteboard.map(tx),
    cabinet: office.cabinet.map(tx),
  };
}

function renderScene() {
  const theme = THEMES[office.theme] ?? THEMES.peach;
  document.getElementById('scene').style.setProperty('--wall', theme.wall);
  document.querySelectorAll('[data-sprite]').forEach((s) => (s.innerHTML = propSVG(s.dataset.sprite)));
  document.getElementById('advisor-svg').innerHTML = advisorSVG(office.advisor.hair, theme.door);
}

function renderHud() {
  document.getElementById('office-name').textContent = tx(office.name);
  document.getElementById('advisor-name').textContent = tx(office.advisor.name);
  document.title = `${tx(office.name)} · MyOffice`;
  document.getElementById('dday').textContent = ddayText(office.deadline) || t('office.noDeadline');
  const pct = progress(office);
  document.getElementById('hud-bar').style.width = `${pct}%`;
  document.getElementById('hud-pct').textContent = `${pct}%`;
}

function renderPanel() {
  document.querySelectorAll('[role=tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
  body.replaceChildren();
  ({ advisor: renderAdvisor, memo: renderMemo, whiteboard: renderWhiteboard, cabinet: renderCabinet })[tab]();
}

// ---------- Advisor (AI chat) ----------
function renderAdvisor() {
  const log = el('div', { className: 'chat-log' });
  office.chat.forEach((m) => {
    const bubble = el('div', { className: `msg ${m.role}` }, el('div', { textContent: tx(m.content) }));
    if (m.role === 'assistant') {
      bubble.append(
        el('button', {
          type: 'button',
          className: 'mini-btn',
          textContent: t('chat.pin'),
          onclick: () => {
            office.whiteboard.push(tx(m.content));
            persist();
            toast(t('chat.pinned'));
          },
        })
      );
    }
    log.append(bubble);
  });
  if (pending) log.append(el('div', { className: 'msg assistant typing', textContent: t('chat.thinking') }));
  if (lastError) {
    log.append(
      el(
        'div',
        { className: 'msg error' },
        el('span', { textContent: t(lastError) }),
        el('button', { type: 'button', className: 'mini-btn', textContent: t('chat.retry'), onclick: ask })
      )
    );
  }

  const input = el('input', { name: 'q', placeholder: t('chat.placeholder'), maxLength: 1000, autocomplete: 'off' });
  const form = el('form', { className: 'chat-form' }, input, el('button', { className: 'btn btn-small', textContent: t('chat.send'), disabled: pending }));
  form.onsubmit = (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q || pending) return;
    office.chat.push({ role: 'user', content: q });
    persist();
    ask();
  };
  const clear = el('button', {
    type: 'button',
    className: 'mini-btn subtle',
    textContent: t('chat.clear'),
    onclick: () => {
      if (!confirm(t('chat.confirmClear'))) return;
      office.chat = [];
      lastError = null;
      persist();
      renderPanel();
    },
  });
  body.append(log, form, clear);
  log.scrollTop = log.scrollHeight;
}

async function ask() {
  pending = true;
  lastError = null;
  renderPanel();
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        office: context(),
        today: new Date().toLocaleDateString('en-CA'),
        messages: office.chat.slice(-12).map((m) => ({ role: m.role, content: tx(m.content) })),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.reply) throw new Error(res.status === 429 ? 'err.rate' : 'err.ai');
    office.chat.push({ role: 'assistant', content: data.reply });
    persist();
  } catch (err) {
    lastError = err.message === 'err.rate' ? 'err.rate' : 'err.ai';
  }
  pending = false;
  if (tab === 'advisor') renderPanel();
}

// ---------- Desk memo (to-do + progress) ----------
function renderMemo() {
  const pct = progress(office);
  const bar = el('div', { className: 'bar big' }, el('div', { className: 'bar-fill' }));
  bar.firstChild.style.width = `${pct}%`;
  const list = el('ul', { className: 'todo-list' });
  office.todos.forEach((item, i) => {
    const box = el('input', {
      type: 'checkbox',
      checked: item.done,
      onchange: () => {
        item.done = box.checked;
        persist();
        renderPanel();
      },
    });
    list.append(
      el(
        'li',
        { className: item.done ? 'done' : '' },
        el('label', {}, box, el('span', { textContent: tx(item.text) })),
        el('button', {
          type: 'button',
          className: 'mini-btn subtle',
          textContent: '✕',
          ariaLabel: t('memo.delete'),
          onclick: () => {
            office.todos.splice(i, 1);
            persist();
            renderPanel();
          },
        })
      )
    );
  });
  if (!office.todos.length) list.append(el('li', { className: 'empty', textContent: t('memo.empty') }));
  body.append(
    el('div', { className: 'memo-progress' }, bar, el('strong', { textContent: `${pct}%` })),
    list,
    addForm('memo.placeholder', 'memo.add', (text) => office.todos.push({ text, done: false }))
  );
}

// ---------- Whiteboard (pinned plans + D-day) ----------
function renderWhiteboard() {
  const head = el(
    'div',
    { className: 'wb-head' },
    el('span', { className: 'badge big', textContent: ddayText(office.deadline) || t('office.noDeadline') }),
    el('span', { textContent: office.deadline ? `${t('wb.deadline')}: ${office.deadline}` : '' })
  );
  const list = el('div', { className: 'wb-list' });
  office.whiteboard.forEach((plan, i) =>
    list.append(
      el(
        'div',
        { className: 'wb-note' },
        el('div', { textContent: tx(plan) }),
        el('button', {
          type: 'button',
          className: 'mini-btn subtle',
          textContent: '✕',
          onclick: () => {
            office.whiteboard.splice(i, 1);
            persist();
            renderPanel();
          },
        })
      )
    )
  );
  if (!office.whiteboard.length) list.append(el('p', { className: 'empty', textContent: t('wb.empty') }));
  body.append(head, list);
}

// ---------- Cabinet (notes & links, also sent to the AI) ----------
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
        el('span', { textContent: '📁 ' }),
        content,
        el('button', {
          type: 'button',
          className: 'mini-btn subtle',
          textContent: '✕',
          onclick: () => {
            office.cabinet.splice(i, 1);
            persist();
            renderPanel();
          },
        })
      )
    );
  });
  if (!office.cabinet.length) list.append(el('li', { className: 'empty', textContent: t('cab.empty') }));
  body.append(list, addForm('cab.placeholder', 'cab.add', (text) => office.cabinet.push(text)));
}

function addForm(phKey, btnKey, onAdd) {
  const input = el('input', { placeholder: t(phKey), maxLength: 300 });
  const form = el('form', { className: 'add-form' }, input, el('button', { className: 'btn btn-small', textContent: t(btnKey) }));
  form.onsubmit = (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) return;
    onAdd(v);
    persist();
    renderPanel();
  };
  return form;
}

function openTab(name) {
  tab = name;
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
  initPage(() => {
    renderHud();
    renderPanel();
  });
  renderScene();
  renderHud();
  renderPanel();
}
