// Draws the AI's chart spec ({type: bar|line|pie, title, unit, labels, values}) as SVG.
// Labels come from the model, so they go in with textContent (never innerHTML).
const NS = 'http://www.w3.org/2000/svg';
const COLORS = ['#ff8a3d', '#3d8bff', '#4caf50', '#e94f64', '#9b6bff', '#f5b800', '#00a6a6', '#8d6e63', '#ff6fb5', '#607d8b', '#c0ca33', '#5c6bc0'];
const W = 320;
const H = 200;

function s(tag, attrs, text) {
  const n = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  if (text != null) n.textContent = text;
  return n;
}

const fmt = (v) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : String(+v.toFixed(2)));
const short = (l, n) => (l.length > n ? `${l.slice(0, n - 1)}…` : l);

function axes(svg, c) {
  const P = { l: 40, r: 10, t: 38, b: 34 };
  // Round the axis to 1/2/5 x 10^k steps so ticks read 0, 2, 4, 6 instead of 0, 1.27, 2.55
  const raw = (Math.max(...c.values, 0) - Math.min(...c.values, 0)) / 4 || 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const tick = [1, 2, 5, 10].map((m) => m * pow).find((v) => v >= raw);
  const max = Math.ceil(Math.max(...c.values, 0) / tick) * tick;
  const min = Math.floor(Math.min(...c.values, 0) / tick) * tick;
  const span = max - min || 1;
  const iw = W - P.l - P.r;
  const ih = H - P.t - P.b;
  const y = (v) => P.t + (ih * (max - v)) / span;
  const step = iw / c.labels.length;
  const x = (i) => P.l + step * i + step / 2;
  for (let v = min; v <= max + tick / 2; v += tick) {
    svg.append(s('line', { x1: P.l, x2: W - P.r, y1: y(v), y2: y(v), class: 'grid' }));
    svg.append(s('text', { x: P.l - 4, y: y(v) + 3, 'text-anchor': 'end', class: 'tick' }, fmt(v)));
  }
  const room = Math.max(3, Math.floor(step / 6)); // characters that fit under one item
  c.labels.forEach((l, i) => svg.append(s('text', { x: x(i), y: H - P.b + 14, 'text-anchor': 'middle', class: 'tick' }, short(l, room))));
  return { x, y, step };
}

function bar(svg, c) {
  const { x, y, step } = axes(svg, c);
  const w = Math.min(step * 0.7, 36);
  c.values.forEach((v, i) => {
    const top = Math.min(y(v), y(0));
    svg.append(s('rect', { x: x(i) - w / 2, y: top, width: w, height: Math.max(1, Math.abs(y(v) - y(0))), fill: COLORS[i % COLORS.length], rx: 2 }));
    svg.append(s('text', { x: x(i), y: top - 4, 'text-anchor': 'middle', class: 'val' }, fmt(v)));
  });
}

function line(svg, c) {
  const { x, y } = axes(svg, c);
  svg.append(s('polyline', { points: c.values.map((v, i) => `${x(i)},${y(v)}`).join(' '), class: 'line' }));
  c.values.forEach((v, i) => {
    svg.append(s('circle', { cx: x(i), cy: y(v), r: 3.5, class: 'dot' }));
    svg.append(s('text', { x: x(i), y: y(v) - 7, 'text-anchor': 'middle', class: 'val' }, fmt(v)));
  });
}

function pie(svg, c) {
  const total = c.values.reduce((a, b) => a + b, 0);
  const [cx, cy, r] = [95, 112, 72];
  let a = -Math.PI / 2;
  c.values.forEach((v, i) => {
    const fill = COLORS[i % COLORS.length];
    const da = (v / total) * Math.PI * 2;
    if (da >= Math.PI * 2 - 1e-9) svg.append(s('circle', { cx, cy, r, fill }));
    else if (da > 0) {
      const p = (t) => `${cx + r * Math.cos(t)},${cy + r * Math.sin(t)}`;
      svg.append(s('path', { d: `M${cx},${cy} L${p(a)} A${r},${r} 0 ${da > Math.PI ? 1 : 0} 1 ${p(a + da)} Z`, fill, class: 'slice' }));
    }
    a += da;
    const ly = 34 + i * 14;
    svg.append(s('rect', { x: 186, y: ly - 8, width: 9, height: 9, fill }));
    svg.append(s('text', { x: 200, y: ly, class: 'tick legend' }, `${short(c.labels[i], 12)} ${Math.round((v / total) * 100)}%`));
  });
}

// Stored chats are user-editable data, so re-check the spec before drawing it.
export const validChart = (c) =>
  ['bar', 'line', 'pie'].includes(c?.type) &&
  Array.isArray(c.labels) &&
  Array.isArray(c.values) &&
  c.labels.length >= 2 &&
  c.labels.length === c.values.length &&
  c.values.every(Number.isFinite) &&
  (c.type !== 'pie' || (c.values.every((v) => v >= 0) && c.values.some((v) => v > 0)));

export function chartEl(c) {
  const summary = c.labels.map((l, i) => `${l} ${fmt(c.values[i])}${c.unit}`).join(', ');
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `${c.title}: ${summary}` });
  svg.append(s('text', { x: W / 2, y: 16, 'text-anchor': 'middle', class: 'chart-title' }, c.unit ? `${c.title} (${c.unit})` : c.title));
  ({ bar, line, pie })[c.type](svg, c);
  return svg;
}
