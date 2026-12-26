// What is selected, how many copies it has, and how a property change is recorded.
import * as state from "./state.js";
import { frame, pageOf, pageNow, isSingle } from "./frame.js";
import { nameOf } from "./names.js";

export const sel = { el: null, tw: null, index: 0, scope: "all", screen: "auto" };
const subs = new Set();
let before = () => {};
export const beforeSelect = (fn) => { before = fn; };
export const onSelect = (fn) => subs.add(fn);
let guess = () => "all"; // which copies a new selection is for
export const setGuess = (fn) => { guess = fn; };
const notify = () => subs.forEach((f) => f());

export const same = (tw, doc = frame.doc) => [...doc.querySelectorAll(`[data-tw="${CSS.escape(tw)}"]`)];
export const peers = () => (sel.tw ? same(sel.tw) : []);

// Several elements can be selected with Shift. sel.el is the one that was added last. Each keeps its place among its copies, to be found again after a reload.
let group = [];
/** Everything that is selected, in the order it was selected. */
export const chosen = () => group.map((g) => g.el).filter((el) => el.isConnected);
export const isMany = () => group.length > 1;
function choose(els) {
  before(); // save a half-typed field on the old element first
  group = els.map((el) => ({ el, tw: el.dataset.tw, index: same(el.dataset.tw).indexOf(el) }));
  const last = group.at(-1);
  sel.el = last?.el || null;
  sel.tw = last?.tw || null;
  sel.index = last ? last.index : 0;
  sel.scope = last ? guess(last.el) : "all";
  notify();
}
export const selectEl = (el) => choose(el ? [el] : []);
/** Add an element to the selection or take it out. */
export function addEl(el) {
  const els = chosen();
  choose(els.includes(el) ? els.filter((n) => n !== el) : [...els, el]);
}
/** A click on what is already selected lets go of it. One of several becomes the only one. */
export const toggleEl = (el) => selectEl(el === sel.el && !isMany() ? null : el);
/** Which copies a change of this element is for. Among several, copies of one element are changed one by one. */
export const scopeOf = (el = sel.el) => (!isMany() || !group.some((g) => g.el === el) ? sel.scope : group.some((g) => g.el !== el && g.tw === el.dataset.tw) ? "one" : guess(el));
/** Find the selection again and keep which copies it is for. */
function again(find) {
  const scope = sel.scope, els = [...new Set(group.map(find).filter(Boolean))];
  choose(els);
  if (els.length) { sel.scope = scope; notify(); }
}
/** After hot reload the old nodes are gone, so find them again. */
export function reselect() {
  if (group.some((g) => !g.el.isConnected)) again((g) => (g.el.isConnected ? g.el : same(g.tw)[g.index] || (isMany() ? null : same(g.tw)[0])));
}
/** The same element on another page, by default on the current one. */
export const twin = (el, to = pageNow()) => { const tw = el.dataset.tw, from = pageOf(el); return from === to ? el : to.ready ? same(tw, to.doc)[same(tw, from.doc).indexOf(el)] || null : null; };
/** After the other page became the current one, the same elements are selected there. */
export const carry = () => again((g) => (frame.ready ? same(g.tw)[g.index] || (isMany() ? null : same(g.tw)[0]) : null));
export const setScope = (s) => { sel.scope = s; notify(); };
export const setScreen = (s) => { sel.screen = s; notify(); };

export const styleOf = (el = sel.el) => frame.win.getComputedStyle(el);
export const px = (prop, el) => parseFloat(styleOf(el).getPropertyValue(prop)) || 0;

// Looks are shared by every screen. Sizes and distances belong to the screen you are on.
const SHARED = /^(color|background-color|font-family|font-weight|opacity|text-align|border-(color|style|width)|transition|animation)/;
export const screenFor = (prop) => (isSingle() ? "both" : sel.screen !== "auto" ? sel.screen : SHARED.test(prop) ? "both" : frame.mode);

export function describe(el) {
  const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80);
  return { tw: el.dataset.tw, name: nameOf(el).name, component: el.dataset.twc || null, tag: el.tagName.toLowerCase(), className: el.getAttribute("class") || "", text };
}

export function makeEdit(el, prop, to, from, extra = {}) {
  const tw = el.dataset.tw, list = same(tw), one = scopeOf(el) === "one" && list.length > 1;
  const index = list.indexOf(el), screen = screenFor(prop);
  return {
    kind: "style", key: ["s", tw, one ? index : "all", screen, prop].join("|"),
    ...describe(el), prop, to: String(to), from: from ?? styleOf(el).getPropertyValue(prop),
    scope: one ? "one" : "all", index, count: list.length, screen, ...extra,
  };
}
export function setStyle(props, froms = {}, el = sel.el) {
  if (!el) return;
  state.put(Object.entries(props).map(([p, v]) => makeEdit(el, p, v, froms[p])));
}

export const isShown = (el) => styleOf(el).display !== "none";
/** Hide a layer or bring it back. It is an edit like any other, for this copy only, on every screen unless one is chosen. */
export function toggleShown(el) {
  const tw = el.dataset.tw, list = same(tw), index = list.indexOf(el), one = list.length > 1, shown = isShown(el);
  const mine = state.all().filter((e) => e.hide && e.tw === tw && (e.scope === "all" || e.index === index) && (e.screen === "both" || e.screen === frame.mode) && (e.to === "none") === !shown);
  if (mine.length) return state.remove(mine.map((e) => e.key));
  const screen = sel.screen === "auto" ? "both" : sel.screen;
  const to = shown ? "none" : /^(A|SPAN|SVG|IMG|B|I|EM|STRONG|BUTTON|PICTURE)$/i.test(el.tagName) ? "inline-block" : "block";
  state.put({ ...makeEdit(el, "display", to), key: ["s", tw, one ? index : "all", screen, "hide"].join("|"), scope: one ? "one" : "all", screen, hide: true });
}
