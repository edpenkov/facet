// Elements collected for a conversation: a numbered list with comments, like attachments in a chat.
import { frame } from "./frame.js";
import { describe, same } from "./target.js";

/** The numbered list with comments (Shift+click, tray at the bottom). Off for now: elements are dragged into the chat one by one. */
export const LIST = false;

const KEY = "facet:picks";
let picks = [], message = "";
const subs = new Set();

export const list = () => picks;
export const text = () => message;
export const subscribe = (fn) => (subs.add(fn), () => subs.delete(fn));
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ picks, message })); } catch {} };
const emit = () => { save(); subs.forEach((f) => f()); };

export function restore() {
  if (!LIST) return;
  try { ({ picks = [], message = "" } = JSON.parse(sessionStorage.getItem(KEY)) || {}); } catch { picks = []; message = ""; }
}

/** Plain data for one element, enough to find it again in the page and in the code. */
export function refOf(el) {
  const copies = same(el.dataset.tw), src = el.tagName === "IMG" && el.getAttribute("src");
  return { page: frame.win.location.pathname, ...describe(el), index: copies.indexOf(el), count: copies.length, ...(src ? { image: src } : {}) };
}
const is = (a, b) => a.page === b.page && a.tw === b.tw && a.index === b.index;
export const elementOf = (p) => (frame.ready && p.page === frame.win.location.pathname ? same(p.tw)[p.index] : null);
export const has = (el) => { const r = refOf(el); return picks.some((p) => is(p, r)); };

export function add(ref) { if (!picks.some((p) => is(p, ref))) { picks = [...picks, { ...ref, comment: "" }]; emit(); } }
export function remove(ref) { picks = picks.filter((p) => !is(p, ref)); emit(); }
export function toggle(el) { const r = refOf(el); picks.some((p) => is(p, r)) ? remove(r) : add(r); }
export function clear() { picks = []; message = ""; emit(); }
// Typing only saves. A redraw here would steal the cursor.
export function comment(ref, value) { ref.comment = value; save(); }
export function setText(value) { message = value; save(); }

const line = (r) => [
  `${r.name} <${r.tag}>${r.component ? ` in ${r.component}` : ""}, ${r.tw.split("#")[0].split(":").slice(0, -1).join(":")}, page ${r.page}`,
  r.count > 1 && `no. ${r.index + 1} of ${r.count}`, r.tw.includes("#") && `class ${r.tw.split("#")[1]}`, r.image && `image ${r.image}`, r.text && `text "${r.text}"`,
].filter(Boolean).join(", ");

/** Elements as text for any chat. One element is one line, so several drops stack up neatly. */
export function toText(refs, request = "") {
  if (refs.length === 1 && !refs[0].comment?.trim() && !request.trim()) return `${line(refs[0])}\n`;
  const lines = refs.map((r, i) => `[${i + 1}] ${line(r)}${r.comment?.trim() ? `\n    comment: ${r.comment.trim()}` : ""}`);
  return ["Elements picked on the site:", ...lines, request.trim() && `\n${request.trim()}`].filter(Boolean).join("\n") + "\n";
}

/** The same list as data, for the /facet batch. */
export const toEdits = () => picks.map((p, i) => ({ kind: "ref", n: i + 1, page: p.page, source: p.tw.split("#")[0], component: p.component, tag: p.tag, className: p.className, text: p.text, ...(p.image ? { image: p.image } : {}), ...(p.count > 1 ? { instance: p.index + 1, count: p.count } : {}), comment: p.comment.trim() }));

// Dragging: our own tray reads the data, any chat reads the plain text.
const MIME = "application/x-facet-ref";
export function dragRefs(e, refs, request = "") {
  e.stopPropagation();
  e.dataTransfer.effectAllowed = "copy";
  e.dataTransfer.setData("text/plain", toText(refs, request));
  e.dataTransfer.setData(MIME, JSON.stringify(refs));
  setTimeout(() => document.dispatchEvent(new CustomEvent("facet:drag", { detail: true })));
}
export const dragEnd = () => document.dispatchEvent(new CustomEvent("facet:drag", { detail: false }));
export const accepts = (e) => e.dataTransfer.types.includes(MIME);
export function dropRefs(e) { JSON.parse(e.dataTransfer.getData(MIME) || "[]").forEach(add); }
