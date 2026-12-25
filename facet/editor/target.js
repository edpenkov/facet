// What is selected, how many copies it has, and how a property change is recorded.
import * as state from "./state.js";
import { frame } from "./frame.js";
import { nameOf } from "./names.js";

export const sel = { el: null, tw: null, index: 0, scope: "all", screen: "auto" };
const subs = new Set();
let before = () => {};
export const beforeSelect = (fn) => { before = fn; };
export const onSelect = (fn) => subs.add(fn);
const notify = () => subs.forEach((f) => f());

export const same = (tw) => [...frame.doc.querySelectorAll(`[data-tw="${CSS.escape(tw)}"]`)];
export const peers = () => (sel.tw ? same(sel.tw) : []);

export function selectEl(el) {
  before(); // save a half-typed field on the old element first
  sel.el = el || null;
  sel.tw = el?.dataset.tw || null;
  sel.index = el ? same(sel.tw).indexOf(el) : 0;
  sel.scope = "all";
  notify();
}
/** A click on what is already selected lets go of it. */
export const toggleEl = (el) => selectEl(el === sel.el ? null : el);
/** After hot reload the old node is gone, so find it again. */
export function reselect() {
  if (sel.el?.isConnected) return;
  const scope = sel.scope, i = sel.index;
  const next = sel.tw ? same(sel.tw)[i] || same(sel.tw)[0] : null;
  if (!next && !sel.el) return;
  selectEl(next);
  if (next) { sel.scope = scope; notify(); }
}
export const setScope = (s) => { sel.scope = s; notify(); };
export const setScreen = (s) => { sel.screen = s; notify(); };

export const styleOf = (el = sel.el) => frame.win.getComputedStyle(el);
export const px = (prop, el) => parseFloat(styleOf(el).getPropertyValue(prop)) || 0;

// Looks are shared by every screen. Sizes and distances belong to the screen you are on.
const SHARED = /^(color|background-color|font-family|font-weight|opacity|text-align|border-(color|style|width)|transition|animation)/;
export const screenFor = (prop) => (sel.screen !== "auto" ? sel.screen : SHARED.test(prop) ? "both" : frame.mode);

export function describe(el) {
  const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80);
  return { tw: el.dataset.tw, name: nameOf(el).name, component: el.dataset.twc || null, tag: el.tagName.toLowerCase(), className: el.getAttribute("class") || "", text };
}

export function makeEdit(el, prop, to, from, extra = {}) {
  const tw = el.dataset.tw, list = same(tw), one = sel.scope === "one" && list.length > 1;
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
