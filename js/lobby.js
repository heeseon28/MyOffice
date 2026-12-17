import { initPage, el, ddayText, toast } from './common.js';
import { buildSamples } from './samples.js';
import { t, tx } from './i18n.js';
import { load, save, uid, progress, THEMES } from './store.js';
import { doorSVG, hairFor } from './sprites.js';

const offices = load();
const dialog = document.getElementById('office-dialog');
const form = document.getElementById('office-form');
let editingId = null;

function render() {
  const doors = offices.map((o) => {
    const theme = THEMES[o.theme] ?? THEMES.peach;
    const door = el('a', { className: 'door', href: `/office?id=${encodeURIComponent(o.id)}` });
    const sprite = el('span', { className: 'obj-svg' });
    sprite.innerHTML = doorSVG(theme.door, theme.dark);
    door.append(el('span', { className: 'door-sign', textContent: tx(o.name) }), sprite);
    if (o.id.startsWith('sample-')) door.append(el('span', { className: 'sample-tag', textContent: t('lobby.sample') }));

    const pct = progress(o);
    const bar = el('div', { className: 'bar' }, el('div', { className: 'bar-fill' }));
    bar.firstChild.style.width = `${pct}%`;
    const info = el(
      'div',
      { className: 'door-info' },
      el('span', { className: 'badge', textContent: ddayText(o.deadline) || '—' }),
      bar,
      el('span', { className: 'pct', textContent: `${pct}%` })
    );
    const actions = el(
      'div',
      { className: 'door-actions' },
      el('button', { type: 'button', className: 'mini-btn icon', textContent: '✎', ariaLabel: t('lobby.edit'), title: t('lobby.edit'), onclick: () => openForm(o) }),
      el('button', { type: 'button', className: 'mini-btn icon danger', textContent: '🗑', ariaLabel: t('lobby.delete'), title: t('lobby.delete'), onclick: () => remove(o) })
    );
    return el('div', { className: 'door-card' }, door, info, actions);
  });
  const add = el('button', { type: 'button', className: 'door-card new-door', textContent: t('lobby.new'), onclick: () => openForm() });
  document.getElementById('doors').replaceChildren(...doors, add);
}

function openForm(office) {
  editingId = office?.id ?? null;
  document.getElementById('form-title').textContent = t(office ? 'form.editTitle' : 'form.newTitle');
  form.reset();
  if (office) {
    form.name.value = tx(office.name);
    form.advisor.value = tx(office.advisor.name);
    form.goal.value = tx(office.goal);
    form.deadline.value = office.deadline ?? '';
    form.preferences.value = tx(office.preferences);
  }
  const current = office?.theme ?? 'peach';
  document.getElementById('theme-options').replaceChildren(
    ...Object.entries(THEMES).map(([key, th]) => {
      const input = el('input', { type: 'radio', name: 'theme', value: key, checked: key === current });
      const swatch = el('label', { className: 'swatch', title: key }, input);
      swatch.style.background = th.door;
      return swatch;
    })
  );
  dialog.showModal();
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form));
  const fields = {
    name: f.name.trim(),
    goal: f.goal.trim(),
    deadline: f.deadline || '',
    preferences: f.preferences.trim(),
    theme: f.theme in THEMES ? f.theme : 'peach',
  };
  const advisorName = f.advisor.trim() || t('form.advisorDefault');
  if (editingId) {
    const o = offices.find((x) => x.id === editingId);
    // Sample offices hold {ko, en} text: keep it unless the user actually changed the field.
    const keep = (old, v) => (tx(old) === v ? old : v);
    Object.assign(o, fields, { name: keep(o.name, fields.name), goal: keep(o.goal, fields.goal), preferences: keep(o.preferences, fields.preferences) });
    o.advisor = { ...o.advisor, name: keep(o.advisor.name, advisorName) };
  } else {
    offices.push({
      id: uid(),
      ...fields,
      advisor: { name: advisorName, hair: hairFor(fields.name) },
      todos: [],
      whiteboard: [],
      cabinet: [],
      chat: [],
    });
  }
  save(offices);
  dialog.close();
  render();
});

// Wipes this browser's offices (tasks, chats included) and brings back the three samples.
document.getElementById('reset-btn').addEventListener('click', () => {
  if (!confirm(t('lobby.confirmReset'))) return;
  offices.splice(0, offices.length, ...buildSamples());
  save(offices);
  render();
  toast(t('lobby.resetDone'));
});

document.getElementById('form-cancel').addEventListener('click', () => dialog.close());

function remove(office) {
  if (!confirm(t('lobby.confirmDelete'))) return;
  offices.splice(offices.indexOf(office), 1);
  save(offices);
  render();
}

initPage(render);
render();
