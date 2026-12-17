// Engine Room: each concept used inside MyOffice, run live on the selected office's data.
import { initPage, el } from './common.js';
import { t, tx } from './i18n.js';
import { load } from './store.js';
import { buildSamples } from './samples.js';
import { advisorSVG, hairFor, FLOOR } from './sprites.js';
import { rank } from './engine/tfidf.js';
import { forecast, dayNum } from './engine/regression.js';
import { Heap } from './engine/heap.js';
import { ADVISOR_FSM, transition } from './engine/fsm.js';
import { LRUCache, backoffDelay } from './engine/net.js';
import { astar } from './engine/astar.js';
import { fnv1a } from './engine/hash.js';
import { planOrder, priorityScore } from './engine/tasks.js';

const offices = load();
if (!offices.length) offices.push(...buildSamples()); // everything deleted: demo on sample data (never saved here)
const pick = document.getElementById('office-pick');
const today = new Date().toLocaleDateString('en-CA');
let office = offices.find((o) => o.id === new URLSearchParams(location.search).get('id')) ?? offices[0];

// Where each concept shows up in the office (the tab the "see it" link opens; null = lobby).
const SECTIONS = { rag: 'cabinet', reg: 'whiteboard', heap: 'memo', topo: 'memo', edf: 'whiteboard', fsm: 'advisor', net: 'advisor', astar: 'whiteboard', hash: null };

// Demo state that survives re-rendering (language switch).
let ragQuery = null;
let fsmState = 'idle';
let fsmMsg = '';
let lru = null;
let lruMsg = '';
let lruHit = null;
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
const searchable = (o) => o.cabinet.map((n) => (n && typeof n === 'object' ? `${n.ko} ${n.en}` : n));

// Every card: what it does in the app → live demo → course + link to where it runs.
function section(key, ...content) {
  const tab = SECTIONS[key];
  const href = tab ? `/office?id=${encodeURIComponent(office.id)}&tab=${tab}` : '/lobby';
  return el(
    'section',
    { className: 'win', id: `e-${key}` },
    el('h2', { className: 'win-title', textContent: t(`e.${key}.title`) }),
    el(
      'div',
      { className: 'win-body engine-body' },
      el('p', { className: 'meta', textContent: t(`e.${key}.where`) }),
      ...content,
      el('div', { className: 'card-foot' }, el('span', { className: 'course-pill', textContent: t(`e.${key}.course`) }), el('a', { className: 'mini-btn', href, textContent: t('engine.see') }))
    )
  );
}

// ---------- TF-IDF retrieval ----------
function ragSection() {
  const notes = office.cabinet.map(tx);
  ragQuery ??= t('e.rag.example');
  const table = el('div', { className: 'rows' });
  const draw = () => {
    table.replaceChildren(
      ...rank(ragQuery, searchable(office)).map((r, i) => {
        const score = el('span', { className: 'score', textContent: r.score.toFixed(3) });
        score.style.setProperty('--w', `${Math.round(r.score * 100)}%`);
        return el('div', { className: `row${i < 3 ? ' hot' : ''}` }, el('span', { className: 'cell-main', textContent: notes[r.index] }), score, el('span', { className: 'tag', textContent: i < 3 ? t('e.rag.sent') : '' }));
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
  const [W, H, L, B, T, R] = [520, 250, 40, 40, 30, 16];
  const start = dayNum(fc.start);
  const deadlineX = office.deadline ? dayNum(office.deadline) - start : null;
  const finishX = fc.finish ? dayNum(fc.finish) - start : null;
  const xMax = Math.max(...fc.points.map(([x]) => x), finishX ?? 0, deadlineX ?? 0, 1) + 1;
  const yMax = fc.total;
  const sx = (x) => L + (x / xMax) * (W - L - R);
  const sy = (y) => H - B - (y / yMax) * (H - B - T);
  const lineEnd = finishX ?? xMax; // the line stops where it reaches all tasks
  const chart = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': t('e.reg.title') });
  const xStep = Math.max(1, Math.ceil(xMax / 6));
  for (let x = 0; x <= xMax; x += xStep) {
    chart.append(svg('line', { x1: sx(x), x2: sx(x), y1: H - B, y2: H - B + 4, class: 'axis' }), svg('text', { x: sx(x), y: H - B + 16, 'text-anchor': 'middle', class: 'label' }, String(x)));
  }
  for (let y = 0; y <= yMax; y += Math.max(1, Math.ceil(yMax / 4))) {
    chart.append(svg('text', { x: L - 8, y: sy(y) + 4, 'text-anchor': 'end', class: 'label' }, String(y)));
  }
  chart.append(
    svg('line', { x1: L, y1: H - B, x2: W - R, y2: H - B, class: 'axis' }),
    svg('line', { x1: L, y1: T, x2: L, y2: H - B, class: 'axis' }),
    svg('line', { x1: L, y1: sy(yMax), x2: W - R, y2: sy(yMax), class: 'guide' }),
    svg('text', { x: (L + W - R) / 2, y: sy(yMax) - 5, 'text-anchor': 'middle', class: 'label' }, t('e.reg.total', { n: yMax })),
    svg('line', { x1: sx(0), y1: sy(fc.line.intercept), x2: sx(lineEnd), y2: sy(Math.min(yMax, fc.line.intercept + fc.line.slope * lineEnd)), class: 'fit' }),
    svg('text', { x: W - R, y: H - 4, 'text-anchor': 'end', class: 'label' }, `${t('e.reg.axisX')} →`),
    svg('text', { x: 4, y: 12, class: 'label' }, `↑ ${t('e.reg.axisY')}`)
  );
  if (deadlineX !== null && deadlineX >= 0) {
    chart.append(svg('line', { x1: sx(deadlineX), y1: T, x2: sx(deadlineX), y2: H - B, class: 'guide deadline' }), svg('text', { x: sx(deadlineX) - 4, y: T + 26, 'text-anchor': 'end', class: 'label' }, t('e.reg.deadline')));
  }
  fc.points.forEach(([x, y]) => chart.append(svg('circle', { cx: sx(x), cy: sy(y), r: 5, class: 'pt' }, svg('title', {}, `${t('e.reg.axisX')} ${x} → ${t('e.reg.axisY')} ${y}`))));
  if (finishX !== null) {
    chart.append(svg('circle', { cx: sx(finishX), cy: sy(yMax), r: 5, class: 'finish' }, svg('title', {}, `${t('e.reg.finish')} ${fc.finish}`)));
  }
  const eq = `y = ${fmt(fc.line.intercept)} + ${fmt(fc.line.slope)}x`;
  const verdict = fc.finish ? `${t('e.reg.finish')} ${fc.finish}` : t('wb.fcStall');
  return section('reg', chart, el('p', { className: 'formula', textContent: `${eq}  →  ${verdict}` }));
}

// ---------- Priority queue (binary heap) ----------
function heapSection() {
  const heap = new Heap((a, b) => a.score > b.score);
  office.todos.filter((x) => !x.done).forEach((x) => heap.push({ text: tx(x.text), score: priorityScore(x, office.deadline, today) }));
  if (!heap.size) return section('heap', el('p', { className: 'empty', textContent: t('wb.noTasks') }));
  const levels = [];
  heap.items.forEach((item, i) => (levels[Math.floor(Math.log2(i + 1))] ??= []).push({ ...item, i }));
  const tree = el(
    'div',
    { className: 'heap' },
    ...levels.map((items) => el('div', { className: 'heap-level' }, ...items.map((x) => el('span', { className: 'heap-node', title: x.text }, el('b', { textContent: `[${x.i}] ${x.score.toFixed(1)}` }), ` ${x.text}`))))
  );
  return section('heap', tree, el('p', { className: 'formula', textContent: `${t('e.heap.array')} = [${heap.items.map((x) => x.score.toFixed(1)).join(', ')}]  ·  parent(i) = ⌊(i−1)/2⌋` }));
}

// ---------- Topological sort ----------
function topoSection() {
  const num = new Map(office.todos.map((x, i) => [x.id, i + 1]));
  const edges = office.todos.flatMap((x) => x.deps.filter((d) => num.has(d)).map((d) => `#${num.get(d)} → #${num.get(x.id)}`));
  const plan = planOrder(office, today);
  return section(
    'topo',
    el('p', { className: 'formula', textContent: `${t('e.topo.edges')}: ${edges.length ? edges.join('   ') : t('e.topo.none')}` }),
    el('ol', { className: 'plain-ol' }, ...plan.order.map((x) => el('li', { textContent: `#${num.get(x.id)} ${tx(x.text)}` }))),
    plan.cyclic.length ? el('p', { className: 'warn', textContent: t('memo.cycle', { names: plan.cyclic.map((x) => tx(x.text)).join(', ') }) }) : ''
  );
}

// ---------- EDF vs MyOffice order ----------
function edfSection() {
  const list = (order) => el('ol', { className: 'plain-ol' }, ...order.map((x) => el('li', {}, tx(x.text), x.due ? el('span', { className: 'muted', textContent: `  ${x.due.slice(5)}` }) : '')));
  return section(
    'edf',
    el(
      'div',
      { className: 'compare' },
      el('div', {}, el('h4', { textContent: t('e.edf.edf') }), list(planOrder(office, today, 'edf').order)),
      el('div', {}, el('h4', { textContent: t('e.edf.ours') }), list(planOrder(office, today).order))
    )
  );
}

// ---------- Finite state machine ----------
function fsmSection() {
  const events = [...new Set(Object.values(ADVISOR_FSM).flatMap(Object.keys))];
  const table = el(
    'table',
    { className: 'fsm' },
    el('tr', {}, el('th', { textContent: t('e.fsm.state') }), ...events.map((e) => el('th', { textContent: e }))),
    ...Object.entries(ADVISOR_FSM).map(([s, row]) => el('tr', { className: s === fsmState ? 'current' : '' }, el('th', { textContent: s }), ...events.map((e) => el('td', { textContent: row[e] ?? '·' }))))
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
          fsmMsg = ADVISOR_FSM[fsmState][e] ? `${fsmState} —${e}→ ${next}` : t('e.fsm.ignored', { e, s: fsmState });
          fsmState = next;
          render();
        },
      })
    )
  );
  const preview = el('span', { className: 'fsm-preview', textContent: t(`fsm.${fsmState}`) });
  return section('fsm', el('div', { className: 'fsm-wrap' }, table), buttons, el('p', { className: 'formula' }, t('e.fsm.now', { s: fsmState }), ' · ', preview, fsmMsg ? ` · ${fsmMsg}` : ''));
}

// ---------- LRU cache + backoff ----------
function netSection() {
  if (!lru) {
    lru = new LRUCache(3);
    [t('chat.s3'), t('chat.s2'), t('chat.s1')].forEach((k) => lru.set(k, true)); // start full so the first miss shows an eviction
  }
  const slots = el('div', { className: 'lru' });
  const status = el('p', { className: 'formula' });
  const draw = () => {
    const keys = [...lru.map.keys()].reverse();
    slots.replaceChildren(
      el('span', { className: 'muted', textContent: t('e.net.order') }),
      ...Array.from({ length: lru.capacity }, (_, i) => el('span', { className: `lru-slot${keys[i] ? ' full' : ''}${keys[i] && keys[i] === lruHit ? ' hit' : ''}`, textContent: keys[i] ?? '—', title: keys[i] ?? '' }))
    );
    status.textContent = lruMsg;
    status.hidden = !lruMsg;
  };
  const input = el('input', { placeholder: t('e.net.key'), maxLength: 40, ariaLabel: t('e.net.key') });
  const form = el('form', { className: 'add-form' }, input, el('button', { className: 'btn btn-small', textContent: t('e.net.access') }));
  form.onsubmit = (e) => {
    e.preventDefault();
    const k = input.value.trim();
    if (!k) return;
    if (lru.get(k) !== undefined) {
      lruMsg = `"${k}" ${t('e.net.hit')}`;
      lruHit = k;
    } else {
      const evicted = lru.set(k, true);
      lruMsg = `"${k}" ${t('e.net.miss')}${evicted ? ` · ${t('e.net.evicted', { k: evicted })}` : ''}`;
      lruHit = null;
    }
    input.value = '';
    draw();
  };
  draw();
  const waits = [0, 1].map((i) => `${t('e.net.attempt', { n: i + 1 })} ${Math.round(backoffDelay(i, 800, () => 0))}–${Math.round(backoffDelay(i, 800, () => 1))}ms`).join('  ·  ');
  return section('net', form, slots, status, el('p', { className: 'formula', textContent: `delay = 800·2ⁿ × (0.5…1)  →  ${waits}` }));
}

// ---------- A* ----------
function astarSection() {
  const goal = FLOOR.spots[astarTarget];
  const { path, expanded, closed } = astar(FLOOR.grid, FLOOR.start, goal);
  const k = ([x, y]) => `${x},${y}`;
  const onPath = new Set((path ?? []).map(k));
  const seen = new Set(closed.map(k));
  const result = t('e.astar.result', { len: path ? path.length - 1 : '∞', n: expanded });
  const grid = el('div', { className: 'tiles', role: 'img', ariaLabel: result });
  grid.style.gridTemplateColumns = `repeat(${FLOOR.grid[0].length}, 1fr)`;
  FLOOR.grid.forEach((row, y) =>
    [...row].forEach((c, x) => {
      const id = `${x},${y}`;
      const cls = c === '#' ? 'wall' : id === k(FLOOR.start) ? 'start' : id === k(goal) ? 'goal' : onPath.has(id) ? 'path' : seen.has(id) ? 'seen' : '';
      grid.append(el('span', { className: `tile ${cls}` }));
    })
  );
  const legend = el('p', { className: 'legend' }, ...['start', 'goal', 'path', 'seen', 'wall'].map((c) => el('span', {}, el('i', { className: `tile ${c}` }), t(`e.astar.lg.${c}`))));
  const select = el('select', { ariaLabel: t('e.astar.target') }, ...Object.keys(FLOOR.spots).map((s) => el('option', { value: s, textContent: t(`tab.${s}`), selected: s === astarTarget })));
  select.onchange = () => {
    astarTarget = select.value;
    render();
    document.querySelector('#e-astar select')?.focus();
  };
  return section('astar', el('label', { className: 'inline' }, t('e.astar.target'), select), grid, legend, el('p', { className: 'formula', textContent: result }));
}

// ---------- FNV-1a ----------
function hashSection() {
  hashName ??= tx(office.name);
  const out = el('div', { className: 'hash-out' });
  const draw = () => {
    const h = fnv1a(hashName);
    const face = el('span', { className: 'obj-svg hash-face' });
    face.innerHTML = advisorSVG(hairFor(hashName), '#ff9a1f');
    out.replaceChildren(face, el('code', { textContent: `fnv1a = 0x${h.toString(16).padStart(8, '0')}\n${h} mod 8 = ${h % 8}` }));
  };
  const input = el('input', { value: hashName, maxLength: 60, ariaLabel: t('e.hash.input') });
  input.oninput = () => {
    hashName = input.value;
    draw();
  };
  draw();
  return section('hash', el('label', { className: 'inline' }, t('e.hash.input'), input), out);
}

const BUILD = { rag: ragSection, reg: regSection, heap: heapSection, topo: topoSection, edf: edfSection, fsm: fsmSection, net: netSection, astar: astarSection, hash: hashSection };

function render() {
  pick.replaceChildren(...offices.map((o) => el('option', { value: o.id, textContent: tx(o.name), selected: o === office })));
  const keys = Object.keys(SECTIONS);
  // The part of the title after the emoji and before "·", e.g. "🔎 메모 검색".
  document.getElementById('toc').replaceChildren(...keys.map((key) => el('a', { href: `#e-${key}`, textContent: t(`e.${key}.title`).split(' · ')[0] })));
  document.getElementById('sections').replaceChildren(...keys.map((key) => BUILD[key]()));
}

pick.onchange = () => {
  office = offices.find((o) => o.id === pick.value);
  ragQuery = null;
  hashName = null;
  render();
};
initPage(() => {
  ragQuery = null;
  lru = null;
  lruMsg = '';
  render();
});
render();
