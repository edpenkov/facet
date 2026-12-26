// All edits live here as plain data. Preview, history and Apply are derived from it.
const KEY = "facet:edits";
let edits = {};
export const place = { page: undefined }; // the page of the site on screen, kept with every edit
let past = [], future = [];
let holding = false, last = { key: "", at: 0 };
const subs = new Set();

export const all = () => Object.values(edits);
export const get = (key) => edits[key];
export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;
export const subscribe = (fn) => (subs.add(fn), () => subs.delete(fn));

function emit() {
  try { sessionStorage.setItem(KEY, JSON.stringify(edits)); } catch {}
  subs.forEach((f) => f());
}
function checkpoint(key) {
  const now = Date.now();
  const same = holding ? last.key === "hold" : last.key === key && now - last.at < 400;
  if (!same) { past.push(JSON.stringify(edits)); if (past.length > 200) past.shift(); future = []; }
  last = { key: holding ? "hold" : key, at: now };
}
export const isHeld = () => holding;
export function hold(on) { holding = on; last = { key: "", at: 0 }; }

/** A change for both screens takes the place of earlier ones for one screen, or they would hide it there. */
export const replaces = (e, old) => e.kind === "style" && old.kind === "style" && e.screen === "both" && old.screen !== "both" && !e.hide === !old.hide && ["tw", "scope", "prop", ...(e.scope === "one" ? ["index"] : [])].every((k) => e[k] === old[k]);

let batch = null;
/** All changes made inside fn count as one, for undo and for the preview. */
export function together(fn) { batch = []; try { fn(); } finally { const list = batch; batch = null; if (list.length) put(list); } }

export function put(list) {
  list = [].concat(list);
  if (batch) return void batch.push(...list);
  checkpoint(list.map((e) => e.key).join());
  edits = { ...edits };
  for (const e of list) {
    const gone = Object.values(edits).filter((x) => replaces(e, x));
    for (const x of gone) delete edits[x.key];
    const from = (edits[e.key] || gone.find((x) => String(x.to) === String(e.from)) || e).from;
    if (String(from) === String(e.to)) delete edits[e.key];
    else { const page = edits[e.key]?.page ?? place.page; edits[e.key] = { ...e, from, ...(page && { page }) }; }
  }
  emit();
}
export function remove(keys) {
  checkpoint("remove" + Math.random());
  edits = Object.fromEntries(Object.entries(edits).filter(([k]) => !keys.includes(k)));
  emit();
}
export function undo() { if (past.length) { future.push(JSON.stringify(edits)); edits = JSON.parse(past.pop()); last.key = ""; emit(); } }
export function redo() { if (future.length) { past.push(JSON.stringify(edits)); edits = JSON.parse(future.pop()); last.key = ""; emit(); } }

/** After the agent wrote a batch: drop what it wrote, keep anything changed since. */
export function settle(sent) {
  edits = Object.fromEntries(Object.entries(edits).filter(([k, e]) => String(sent[k]) !== String(e.to)));
  past = []; future = [];
  emit();
}
export function restore() {
  try { edits = JSON.parse(sessionStorage.getItem(KEY) ?? sessionStorage.getItem(KEY + location.pathname)) || {}; edits = Object.fromEntries(Object.entries(edits).filter(([, e]) => e.kind !== "note")); } catch { edits = {}; }
}
/** Drop edits whose element no longer matches the code. */
export function prune(ok) {
  const before = Object.keys(edits).length;
  edits = Object.fromEntries(Object.entries(edits).filter(([, e]) => ok(e)));
  if (Object.keys(edits).length !== before) emit();
}
