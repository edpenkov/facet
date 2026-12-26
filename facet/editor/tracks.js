// The rows of the timeline: the layers inside the selected one that move, and under each layer its own animations.

const parentsTo = (el, root) => { const out = []; for (let n = el; n; n = n.parentElement) { if (n === root || n.dataset?.tw) out.unshift(n); if (n === root) return out; } return null; };
/** Position of an element from the top of the page, to keep layers in the order they have there. */
const order = (el) => { const out = []; for (let n = el; n?.parentElement; n = n.parentElement) out.unshift([...n.parentElement.children].indexOf(n)); return out; };
const before = (a, b) => { const x = order(a), y = order(b); for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return (x[i] ?? -1) - (y[i] ?? -1); return 0; };

/** Rows from top to bottom: { kind: "layer", el, depth, all, shut } or { kind: "track", track, depth } or { kind: "head" }, what else runs in the same sequence. rails: which lines of the tree go on below a row. */
export function rowsOf(tracks, root, closed = new Set()) {
  const nodes = new Map(), rows = [], outside = [];
  const node = (el) => { if (!nodes.has(el)) nodes.set(el, { el, own: [], kids: [] }); return nodes.get(el); };
  for (const t of tracks) {
    const path = parentsTo(t.el, root);
    if (!path) { outside.push(t); continue; }
    path.forEach((el, i) => { const n = node(el); if (i) { const up = node(path[i - 1]); if (!up.kids.includes(n)) up.kids.push(n); } });
    node(t.el).own.push(t);
  }
  // A layer that only wraps one other moving layer says nothing here.
  const slim = (n) => { n.kids = n.kids.map(slim).sort((a, b) => before(a.el, b.el)); return n.el !== root && !n.own.length && n.kids.length === 1 ? n.kids[0] : n; };
  const all = (n) => [...n.own, ...n.kids.flatMap(all)];
  const walk = (n, depth) => {
    const shut = closed.has(n.el);
    rows.push({ kind: "layer", el: n.el, depth, all: all(n), shut });
    if (shut) return;
    n.own.forEach((track) => rows.push({ kind: "track", track, depth: depth + 1 }));
    n.kids.forEach((k) => walk(k, depth + 1));
  };
  if (nodes.has(root)) walk(slim(nodes.get(root)), 0);
  if (outside.length) {
    if (rows.length) rows.push({ kind: "head", depth: -1 });
    for (const el of new Set(outside.map((t) => t.el))) walk({ el, own: outside.filter((t) => t.el === el), kids: [] }, 0);
  }
  rows.forEach((r, i) => {
    r.rails = Array.from({ length: Math.max(0, r.depth) }, (_, k) => {
      for (let j = i + 1; j < rows.length && rows[j].depth > k; j++) if (rows[j].depth === k + 1) return true;
      return false;
    });
  });
  return rows;
}
