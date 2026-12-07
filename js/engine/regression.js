// Least-squares line y = intercept + slope * x. null if there are not two different x values.
export function fitLine(points) {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((s, [x]) => s + x, 0) / n;
  const my = points.reduce((s, [, y]) => s + y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const [x, y] of points) {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (y - my);
  }
  if (!sxx) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}

export const dayNum = (ymd) => Math.round(Date.parse(`${ymd}T00:00:00Z`) / 864e5);
export const fromDayNum = (n) => new Date(n * 864e5).toISOString().slice(0, 10);

// Finish-date forecast: x = days since the first completion, y = tasks completed so far.
// Today is added as a point, so days without progress pull the pace down.
export function forecast(todos, today) {
  const done = todos.filter((x) => x.done);
  const dates = done.filter((x) => x.doneAt).map((x) => dayNum(x.doneAt)).sort((a, b) => a - b);
  if (!dates.length || done.length === todos.length) return null;
  const undated = done.length - dates.length; // finished before dates were recorded
  const t0 = dayNum(today);
  const counts = new Map();
  dates.forEach((d, i) => counts.set(d, i + 1 + undated)); // last running total of each day
  if (dates.at(-1) < t0) counts.set(t0, done.length);
  const points = [...counts].map(([d, c]) => [d - dates[0], c]);
  const line = fitLine(points);
  const result = { points, line, start: fromDayNum(dates[0]), total: todos.length, finish: null };
  if (!line || line.slope <= 0) return result;
  const x = Math.ceil((todos.length - line.intercept) / line.slope);
  return { ...result, perDay: line.slope, finish: fromDayNum(Math.max(dates[0] + x, t0)) };
}
