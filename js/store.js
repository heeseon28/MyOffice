import { buildSamples } from './samples.js';

const KEY = 'myoffice.offices.v1';

export const THEMES = {
  peach: { wall: '#ffe8c7', door: '#e8743b', dark: '#b5521f' },
  sky: { wall: '#d9f0ff', door: '#3b82c4', dark: '#245d94' },
  lilac: { wall: '#ece3ff', door: '#8a5cd1', dark: '#623aa3' },
  mint: { wall: '#dcf6e6', door: '#2f9e6a', dark: '#1f7049' },
};

export function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(data)) {
      // Repair what can be repaired, drop what cannot, so one bad entry never wipes the rest.
      const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' || typeof x === 'string') : []);
      return data
        .filter((o) => o && typeof o === 'object' && typeof o.id === 'string')
        .map((o) => ({
          ...o,
          advisor: o.advisor && typeof o.advisor === 'object' ? o.advisor : { name: '', hair: '#3b2a20' },
          todos: normalizeTodos(list(o.todos).filter((x) => typeof x === 'object')),
          whiteboard: list(o.whiteboard),
          cabinet: list(o.cabinet),
          chat: list(o.chat).filter((x) => typeof x === 'object'),
        }));
    }
  } catch {
    // corrupted storage: fall through and re-seed samples
  }
  const samples = buildSamples();
  save(samples);
  return samples;
}

// Older saved tasks only have { text, done }: fill in the planning fields with defaults.
export const normalizeTodos = (todos) => todos.map((x) => ({ id: uid(), importance: 2, est: 30, deps: [], ...x }));

export const save = (offices) => localStorage.setItem(KEY, JSON.stringify(offices));

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;

export function progress(office) {
  const n = office.todos.length;
  return n ? Math.round((office.todos.filter((x) => x.done).length / n) * 100) : 0;
}

// Days from today to deadline ("YYYY-MM-DD"), in local time. null if no deadline.
export function daysLeft(deadline, today = new Date()) {
  if (!deadline) return null;
  const [y, m, d] = deadline.split('-').map(Number);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((new Date(y, m - 1, d) - start) / 864e5);
}
