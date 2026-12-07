import { Heap } from './heap.js';

// Topological sort with Kahn's algorithm (a BFS over in-degrees).
// The queue is a priority queue, so among the nodes that are ready, the best one (by `before`) comes first.
// nodes: [{ id, deps: [id] }]. Deps that are not in the list count as finished.
// Returns { order: nodes, cyclic: nodes stuck in a dependency cycle }.
export function topoSort(nodes, before = () => false) {
  const ids = new Set(nodes.map((n) => n.id));
  const indeg = new Map(nodes.map((n) => [n.id, 0]));
  const next = new Map(nodes.map((n) => [n.id, []]));
  for (const n of nodes) {
    for (const d of new Set(n.deps)) {
      if (!ids.has(d) || d === n.id) continue;
      indeg.set(n.id, indeg.get(n.id) + 1);
      next.get(d).push(n);
    }
  }
  const queue = new Heap(before);
  nodes.forEach((n) => indeg.get(n.id) === 0 && queue.push(n));
  const order = [];
  while (queue.size) {
    const n = queue.pop();
    order.push(n);
    for (const m of next.get(n.id)) {
      indeg.set(m.id, indeg.get(m.id) - 1);
      if (indeg.get(m.id) === 0) queue.push(m);
    }
  }
  const sorted = new Set(order);
  return { order, cyclic: nodes.filter((n) => !sorted.has(n)) };
}
