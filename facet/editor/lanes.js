// Where the branches of the history stand next to the list: the current one is on the left, the others to the right of it.

/** nodes: { id, parent } from old to new. Rows from new to old, the last one is the start: { id, lane, up, down, forks }. up and down are the lanes with a line above and below the middle of the row, forks are those that begin here. */
export function lanes(nodes, at) {
  const kids = new Map(), by = new Map(nodes.map((n) => [n.id, n]));
  for (const n of nodes) kids.set(n.parent, [...(kids.get(n.parent) || []), n.id]);
  const rows = [...nodes.map((n) => n.id).reverse(), null], row = new Map(rows.map((id, i) => [id, i])), lane = new Map(), spans = [];
  let tip = at;
  while (kids.get(tip)?.length) tip = kids.get(tip).at(-1);
  const lay = (from) => {
    const mine = [];
    let id = from;
    while (id !== null && !lane.has(id)) { mine.push(id); id = by.get(id).parent; }
    const a = row.get(from), b = row.get(id);
    let l = 0;
    while (spans.some((s) => s.lane === l && s.a <= b && a <= s.b)) l++;
    for (const m of mine) lane.set(m, l);
    if (!spans.length) lane.set(null, l);
    spans.push({ lane: l, a, b, root: !spans.length });
  };
  lay(tip);
  for (const id of rows) if (id !== null && !kids.has(id) && !lane.has(id)) lay(id);
  return rows.map((id, i) => ({
    id, lane: lane.get(id),
    up: spans.filter((s) => s.a < i && i <= s.b).map((s) => s.lane),
    down: spans.filter((s) => s.a <= i && i < s.b).map((s) => s.lane),
    forks: spans.filter((s) => !s.root && s.b === i).map((s) => s.lane),
  }));
}
