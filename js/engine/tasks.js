// Task planning built on the engine: priority scores, dependency-aware order, quick-add parsing, EDF day plan.
import { topoSort } from './graph.js';
import { dayNum, fromDayNum } from './regression.js';

// Score = importance (1-3) × urgency. Urgency is 10 / (days left + 1), using the task's own due date or the office deadline.
export function priorityScore(todo, deadline, today) {
  const due = todo.due || deadline;
  const days = due ? Math.max(dayNum(due) - dayNum(today), 0) : 30;
  return todo.importance * (10 / (days + 1));
}

// Open tasks in an order that respects dependencies.
// by = 'priority': highest score first among ready tasks. by = 'edf': earliest due date first (Earliest Deadline First).
export function planOrder(office, today, by = 'priority') {
  const open = office.todos
    .map((x, idx) => ({ ...x, idx, score: priorityScore(x, office.deadline, today), dueN: dayNum(x.due || office.deadline || '9999-12-31') }))
    .filter((x) => !x.done);
  const byScore = (a, b) => a.score > b.score || (a.score === b.score && a.idx < b.idx);
  const before = by === 'edf' ? (a, b) => a.dueN < b.dueN || (a.dueN === b.dueN && byScore(a, b)) : byScore;
  return topoSort(open, before);
}

// Quick-add syntax: "Make slides !3 @12-10 ~45m #2"
//   !1..!3 importance · @MM-DD or @YYYY-MM-DD due date · ~45m / ~2h estimate · #n = after task number n
export function parseTask(input, todos, today) {
  const task = { importance: 2, est: 30, deps: [] };
  const text = input
    .replace(/(^|\s)!([1-3])(?=\s|$)/g, (_, s, n) => {
      task.importance = Number(n);
      return s;
    })
    .replace(/(^|\s)@(?:(\d{4})-)?(\d{1,2})-(\d{1,2})(?=\s|$)/g, (m, s, y, mo, d) => {
      const year = Number(y ?? today.slice(0, 4));
      let due = `${year}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
      if (!y && due < today) due = `${year + 1}${due.slice(4)}`; // "@01-05" in December means next year
      const n = dayNum(due);
      if (!Number.isFinite(n) || fromDayNum(n) !== due) return m; // not a real date (e.g. 02-30): keep the text
      task.due = due;
      return s;
    })
    .replace(/(^|\s)~(\d{1,3})(m|h|분|시간)(?=\s|$)/g, (_, s, n, unit) => {
      task.est = Math.min(Math.max(Number(n) * (unit === 'h' || unit === '시간' ? 60 : 1), 1), 600);
      return s;
    })
    .replace(/(^|\s)#(\d{1,2})(?=\s|$)/g, (m, s, n) => {
      const dep = todos[Number(n) - 1];
      if (!dep) return m;
      task.deps.push(dep.id);
      return s;
    });
  return { ...task, text: text.replace(/\s+/g, ' ').trim() };
}

// Fill today's free time with tasks in the given order. The last task that does not fit is cut short.
export function packDay(tasks, startMin, freeMin) {
  const blocks = [];
  const later = [];
  let t = startMin;
  let left = freeMin;
  for (const task of tasks) {
    if (left <= 0) {
      later.push(task);
      continue;
    }
    const len = Math.min(task.est, left);
    blocks.push({ task, start: t, end: t + len, partial: len < task.est });
    t += len;
    left -= len;
  }
  return { blocks, later };
}

export const hhmm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
