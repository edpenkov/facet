// Writing on the page. A double click opens a text, every letter goes into one change of the kind "text", a new line is "\n" in it.
// React owns the text nodes, so they are never taken out: the first one gets the new words, the others are emptied, and new lines stand next to them.
import * as state from "./state.js";
import { pageOf } from "./frame.js";
import { sel, same, describe } from "./target.js";

const kept = new Map(); // text node or line break -> what it was before
const extra = new WeakSet(); // what was added here
let shows = []; // { el, run, text, nodes, first, added }
let now = null; // the text that is open: { el, run, box, from, put }

const isText = (n) => n.nodeType === 3, isBreak = (n) => n.nodeName === "BR", was = (n) => kept.get(n) ?? n.data;
/** Stretches of plain text in an element, with the line breaks in them. Elements such as <em> stand between two of them. */
function runsOf(el) {
  const runs = [[]];
  for (const n of el.childNodes) {
    if (extra.has(n) || n.nodeType === 8) continue;
    if (isText(n) || isBreak(n)) runs.at(-1).push(n); else runs.push([]);
  }
  return runs.filter((r) => r.some((n) => isText(n) && was(n).trim()));
}
export const tidy = (s) => s.replace(/[ \t\r\n\f]+/g, " ");
/** Spaces at the ends count only next to another element. */
export const clean = (s, alone) => { const t = s.replace(/\u00a0/g, " ").replace(/ *\n */g, "\n"); return alone ? t.trim() : t.replace(/^\n+|\n+$/g, ""); };
const alone = (el) => ![...el.childNodes].some((n) => n.nodeType === 1 && !isBreak(n) && !extra.has(n));
const original = (el, nodes) => { const raw = /^(pre|break)/.test(pageOf(el).win.getComputedStyle(el).whiteSpace); return clean(nodes.map((n) => (isBreak(n) ? "\n" : raw ? was(n) : tidy(was(n)))).join(""), alone(el)); };

function lay(el, run, text, box) {
  const nodes = runsOf(el)[run];
  if (!nodes) return null;
  const lines = box ? [""] : text.split("\n"), first = nodes.find(isText), doc = el.ownerDocument, added = box ? [box] : lines.slice(1).flatMap((l) => [doc.createElement("br"), doc.createTextNode(l)]);
  for (const n of nodes) {
    if (!kept.has(n)) kept.set(n, isBreak(n) ? n.style.display : n.data);
    if (isBreak(n)) n.style.display = "none"; else n.data = n === first ? lines[0] : "";
  }
  added.forEach((n) => extra.add(n));
  first.after(...added);
  return { el, run, text, nodes, first, line: lines[0], added };
}
const whole = (s) => s.first.parentNode === s.el && s.first.data === s.line && s.added.every((n) => n.parentNode === s.el);
function lift(s) {
  s.added.forEach((n) => n.remove());
  // What React wrote in the meantime is newer than what was kept.
  for (const n of s.nodes) { if (isBreak(n)) n.style.display = kept.get(n) || ""; else if (n.data === (n === s.first ? s.line : "")) n.data = kept.get(n); kept.delete(n); }
}

/** Show the changed words on both pages. pages: those where React has started. */
export function paintText(pages) {
  const want = [];
  for (const e of state.all()) if (e.kind === "text") for (const p of pages) if (p.ready && p.settled) {
    const list = same(e.tw, p.doc);
    for (const el of e.scope === "one" ? [list[e.index]] : list) if (el && !(now?.el === el && now.run === e.run)) want.push({ el, run: e.run, text: e.to });
  }
  const stays = (s) => want.some((x) => x.el === s.el && x.run === s.run && x.text === s.text) && whole(s);
  shows = shows.filter((s) => { if (stays(s)) return true; lift(s); return false; });
  for (const x of want) if (!shows.some((s) => s.el === x.el && s.run === x.run)) { const s = lay(x.el, x.run, x.text); if (s) shows.push(s); }
}

const read = (box) => { let out = ""; const go = (n) => { for (const c of n.childNodes) { if (isText(c)) out += c.data; else if (isBreak(c)) out += "\n"; else { if (out && !out.endsWith("\n")) out += "\n"; go(c); } } }; go(box); return out; };

export const isWriting = () => !!now;
export const isInText = (n) => !!now?.box.contains(n);
/** Can this element be written in? */
export const hasWords = (el) => !!el && runsOf(el).length > 0;

/** Open the text of an element. x, y: where in the page the pointer is, for the cursor. */
export function write(el, { x, y, run } = {}) {
  finish();
  const p = pageOf(el), doc = p.doc, runs = runsOf(el);
  if (!p.settled || !runs.length) return false;
  const under = () => (x == null ? null : doc.caretRangeFromPoint?.(x, y));
  if (run == null) {
    const at = under()?.startContainer, shown = shows.find((s) => s.el === el && (s.nodes.includes(at) || s.added.includes(at)));
    // Next to the words the closest stretch is meant.
    run = shown ? shown.run : Math.max(0, runs.findIndex((r) => r.includes(at)));
  }
  const nodes = runs[run], list = same(el.dataset.tw), index = list.indexOf(el);
  if (!nodes) return false;
  const from = original(el, nodes), old = shows.find((s) => s.el === el && s.run === run), text = old ? old.text : from;
  // Copies with their own words are changed one by one, copies that all say the same go together.
  const alike = list.every((n) => { const r = runsOf(n)[run]; return r && original(n, r) === from; }), one = list.length > 1 && (!alike || sel.scope === "one");
  const prop = runs.length > 1 ? `text ${run + 1}` : "text", tw = el.dataset.tw, single = alone(el);
  const edit = { ...describe(el), kind: "text", key: ["t", tw, one ? index : "all", run].join("|"), prop, run, text: from.replace(/\n/g, " ").slice(0, 80), from, scope: one ? "one" : "all", index, count: list.length, screen: "both" };
  const box = doc.createElement("span");
  box.setAttribute("contenteditable", "plaintext-only"); box.spellcheck = false;
  box.style.cssText = "outline:none;white-space:pre-wrap;user-select:text;-webkit-user-select:text;cursor:text;min-width:1px";
  box.textContent = text;
  if (old) { lift(old); shows = shows.filter((s) => s !== old); }
  const link = el.closest("a"), drags = link?.getAttribute("draggable");
  if (link) link.draggable = false; // or pulling over the words would drag the link
  now = { el, run, box, laid: lay(el, run, text, box), back: () => { if (!link) return; if (drags == null) link.removeAttribute("draggable"); else link.setAttribute("draggable", drags); } };
  const put = () => state.put({ ...edit, to: clean(read(box), single) });
  state.hold(true); // all that is written until the end is one step for undo
  box.addEventListener("input", put);
  for (const t of ["keydown", "keyup", "keypress", "beforeinput", "paste", "copy", "cut"]) box.addEventListener(t, (e) => e.stopPropagation());
  box.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); finish(); }
    else if ((e.metaKey || e.ctrlKey) && e.code === "KeyA") { e.preventDefault(); p.win.getSelection().selectAllChildren(box); }
    else if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === "z" || (e.code === "KeyZ" && /[^\x00-\x7f]/.test(e.key)))) { e.preventDefault(); doc.execCommand(e.shiftKey ? "redo" : "undo"); } // only what was typed here
    else if (e.key === " " && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); doc.execCommand("insertText", false, " "); } // in a button Space would press it
  });
  box.addEventListener("keyup", (e) => { if (e.key === " ") e.preventDefault(); });
  box.addEventListener("blur", () => finish());
  p.win.focus(); box.focus({ preventScroll: true });
  const at = under(), pick = p.win.getSelection();
  if (at && box.contains(at.startContainer)) pick.setBaseAndExtent(at.startContainer, at.startOffset, at.startContainer, at.startOffset); else { pick.selectAllChildren(box); if (x != null) pick.collapseToEnd(); }
  document.dispatchEvent(new CustomEvent("facet:writing", { detail: true }));
  return true;
}

/** Close the text and keep what was written. */
export function finish() {
  if (!now) return;
  const { laid, back } = now;
  now = null; // before the box goes: taking it out sends blur
  if (laid) lift(laid);
  back(); state.hold(false);
  document.dispatchEvent(new CustomEvent("facet:writing", { detail: false }));
}
