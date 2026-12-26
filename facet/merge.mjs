// Joins two versions of a text that come from the same one. No AI: what only one side changed is taken, the rest is asked.

/** For each item of a its place in b, or -1. Always in growing order. */
function match(a, b) {
  const to = new Array(a.length).fill(-1);
  let s = 0, e = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) { to[s] = s; s++; }
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) { to[a.length - 1 - e] = b.length - 1 - e; e++; }
  const n = a.length - s - e, m = b.length - s - e;
  if (!n || !m || n * m > 9e6) return to; // too much to compare: the middle counts as one change
  const w = m + 1, len = new Uint32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i * w + j] = a[s + i] === b[s + j] ? len[(i + 1) * w + j + 1] + 1 : Math.max(len[(i + 1) * w + j], len[i * w + j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[s + i] === b[s + j]) { to[s + i] = s + j; i++; j++; } else if (len[(i + 1) * w + j] >= len[i * w + j + 1]) i++; else j++;
  }
  return to;
}
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Pieces in order: { same } where nothing has to be asked, or { base, left, right }. */
function pieces(base, left, right) {
  const l = match(base, left), r = match(base, right), out = [];
  let i = 0, a = 0, b = 0;
  while (i < base.length || a < left.length || b < right.length) {
    if (i < base.length && l[i] === a && r[i] === b) { out.push({ same: [base[i]] }); i++; a++; b++; continue; }
    let j = i;
    while (j < base.length && (l[j] < 0 || r[j] < 0)) j++;
    const end = j === base.length, was = base.slice(i, j), x = left.slice(a, end ? undefined : l[j]), y = right.slice(b, end ? undefined : r[j]);
    out.push(eq(x, y) || eq(y, was) ? { same: x } : eq(x, was) ? { same: y } : { base: was, left: x, right: y });
    i = j; a = end ? left.length : l[j]; b = end ? right.length : r[j];
  }
  return out;
}

const words = (line) => line.match(/\s+|[;{}()<>"'`,]|[^\s;{}()<>"'`,]+/g) || [];
const property = (line) => line.match(/^\s*([\w-]+)\s*:[^{}]*;\s*$/)?.[1];
/** "md:text-[64px]" sets the same thing as "md:text-lg". */
const stem = (name) => name.replace(/\[[^\]]*\]/g, "").replace(/-[^-:]*$/, "");
/** Both sides added something new in the same place. Different properties or classes can live together. */
function together(left, right, line) {
  const apart = (f, x, y) => { const p = x.map(f), q = y.map(f); return p.every(Boolean) && q.every(Boolean) && !p.some((v) => q.includes(v)); };
  if (line === undefined) return apart(property, left, right);
  const names = (list) => list.filter((w) => w.trim());
  return /class/i.test(line) && [...names(left), ...names(right)].every((w) => /^[\w:[\]./%#!-]+$/.test(w)) && apart(stem, names(left), names(right));
}

const MOST = 3; // more differences than this in one line, and the whole line is asked about
/** ask({ base, left, right, line }) returns the text to take. line counts from 1 in the result. */
export function merge(base, left, right, ask) {
  const out = [];
  const asked = (p, a, b, was) => ask({ base: was, left: a, right: b, line: out.length + 1 });
  const put = (text) => { if (text !== null) out.push(...text.split("\n")); };
  for (const p of pieces(base.split("\n"), left.split("\n"), right.split("\n"))) {
    if (p.same) { out.push(...p.same); continue; }
    if (!p.base.length && together(p.left, p.right)) { out.push(...p.left, ...p.right); continue; }
    if (p.base.length && p.base.length === p.left.length && p.base.length === p.right.length) {
      p.base.forEach((was, i) => {
        const inside = pieces(words(was), words(p.left[i]), words(p.right[i])), open = inside.filter((x) => !x.same && !(!x.base.length && together(x.left, x.right, was)));
        if (open.length > MOST) return put(asked(p, p.left[i], p.right[i], was));
        out.push(inside.map((x) => (x.same ? x.same.join("") : open.includes(x) ? asked(x, x.left.join(""), x.right.join(""), x.base.join("")) : [...x.left, ...(/^\s/.test(x.right[0]) ? [] : [" "]), ...x.right].join(""))).join(""));
      });
      continue;
    }
    // null: this side has no lines here at all, which is not the same as an empty line.
    const text = (list) => (list.length ? list.join("\n") : null);
    put(asked(p, text(p.left), text(p.right), text(p.base)));
  }
  return out.join("\n");
}
