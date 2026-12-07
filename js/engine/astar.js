import { Heap } from './heap.js';

// A* search on a tile grid ('#' = blocked), 4-way moves of cost 1.
// Manhattan distance never overestimates on such a grid (admissible), so the path found is a shortest one.
// Returns { path: [[x, y], ...] from start to goal, or null; expanded: count; closed: tiles popped, in order }.
export function astar(grid, [sx, sy], [gx, gy]) {
  const W = grid[0].length;
  const H = grid.length;
  const key = (x, y) => y * W + x;
  const h = (x, y) => Math.abs(x - gx) + Math.abs(y - gy);
  const g = new Map([[key(sx, sy), 0]]);
  const from = new Map();
  const open = new Heap((a, b) => a.f < b.f || (a.f === b.f && a.h < b.h));
  open.push({ x: sx, y: sy, g: 0, h: h(sx, sy), f: h(sx, sy) });
  const closed = [];
  while (open.size) {
    const c = open.pop();
    const ck = key(c.x, c.y);
    if (c.g > g.get(ck)) continue; // stale entry: a shorter way here was found later
    closed.push([c.x, c.y]);
    if (c.x === gx && c.y === gy) {
      const path = [[gx, gy]];
      for (let k = ck; from.has(k); ) {
        k = from.get(k);
        path.unshift([k % W, Math.floor(k / W)]);
      }
      return { path, expanded: closed.length, closed };
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c.x + dx;
      const y = c.y + dy;
      if (x < 0 || y < 0 || x >= W || y >= H || grid[y][x] === '#') continue;
      const nk = key(x, y);
      const ng = c.g + 1;
      if (ng < (g.get(nk) ?? Infinity)) {
        g.set(nk, ng);
        from.set(nk, ck);
        open.push({ x, y, g: ng, h: h(x, y), f: ng + h(x, y) });
      }
    }
  }
  return { path: null, expanded: closed.length, closed };
}
