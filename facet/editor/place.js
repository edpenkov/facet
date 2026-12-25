// Size and place of the selected element: what the handles on the page and the Position fields change.
import * as state from "./state.js";
import { sel, setStyle, styleOf, px } from "./target.js";

const MEDIA = /^(IMG|VIDEO|PICTURE|SVG|CANVAS|IFRAME)$/i;
export const isMedia = (el = sel.el) => MEDIA.test(el.tagName);
const flat = (el, s = styleOf(el)) => s.display === "inline" && !isMedia(el); // text in a line has no size of its own
const lines = (el) => /flex|grid/.test(styleOf(el).display);
const add = (el, ...props) => props.reduce((n, p) => n + px(p, el), 0);

/** Outer size in page pixels, without the effect of transforms. */
export function size(el = sel.el) {
  const s = styleOf(el), w = parseFloat(s.width), h = parseFloat(s.height);
  if (flat(el, s) || Number.isNaN(w) || Number.isNaN(h)) { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; }
  if (s.boxSizing === "border-box") return { w, h };
  return { w: w + add(el, "padding-left", "padding-right", "border-left-width", "border-right-width"), h: h + add(el, "padding-top", "padding-bottom", "border-top-width", "border-bottom-width") };
}

/** Give the element an outer size. Limits that would hold it back move along. */
export function sizeTo(want) {
  const el = sel.el, s = styleOf(el), now = size(el), props = {}, up = el.parentElement && styleOf(el.parentElement);
  if (flat(el, s)) props.display = "inline-block";
  for (const [k, prop, along] of [["w", "width", /^row/], ["h", "height", /^column/]]) {
    if (want[k] == null) continue;
    const inner = parseFloat(s[prop]), extra = flat(el, s) || Number.isNaN(inner) ? 0 : now[k] - inner;
    const v = `${Math.max(0, Math.round(want[k] - extra))}px`;
    props[prop] = v;
    const max = s.getPropertyValue(`max-${prop}`), min = s.getPropertyValue(`min-${prop}`);
    if (/px$/.test(max) && parseFloat(max) < parseFloat(v)) props[`max-${prop}`] = v;
    if (/px$/.test(min) && parseFloat(min) > parseFloat(v)) props[`min-${prop}`] = v;
    // An element that stretches along its row ignores its own size.
    if (up && /flex/.test(up.display) && along.test(up.flexDirection) && (s.flexGrow !== "0" || !/^auto$/.test(s.flexBasis))) Object.assign(props, { "flex-grow": "0", "flex-basis": "auto" });
  }
  setStyle(props);
}

/** Where the element is now, to count a move from. Null: it sticks to the screen and cannot be moved. */
export function start(el = sel.el) {
  const s = styleOf(el);
  if (s.position === "sticky") return null;
  return { free: /absolute|fixed/.test(s.position), x: px("left", el), y: px("top", el), right: px("right", el), bottom: px("bottom", el) };
}
/** Move by a distance from that place. Others on the page stay where they are. */
export function shift(from, dx, dy) {
  dx = Math.round(dx); dy = Math.round(dy);
  if (from.free) return setStyle({ ...(dx || moved("left") ? { left: `${from.x + dx}px`, right: `${from.right - dx}px` } : {}), ...(dy || moved("top") ? { top: `${from.y + dy}px`, bottom: `${from.bottom - dy}px` } : {}) });
  const x = from.x + dx, y = from.y + dy, fresh = styleOf().position === "static" || state.all().some((e) => e.prop === "position" && e.tw === sel.tw && e.from === "static");
  const v = (n) => (fresh && !n ? "auto" : `${n}px`);
  setStyle({ position: fresh && !x && !y ? "static" : "relative", left: v(x), top: v(y) });
}
const moved = (prop) => state.all().some((e) => e.prop === prop && e.tw === sel.tw);

/** Out of the flow, so it can be dragged anywhere without the layout pulling it back. */
export const isFree = (el = sel.el) => /absolute|fixed/.test(styleOf(el).position);

/** Free room around the element inside its parent. */
function room(el = sel.el) {
  const up = el.parentElement;
  if (!up) return null;
  const a = el.getBoundingClientRect(), b = up.getBoundingClientRect(), s = styleOf(up), n = (p) => parseFloat(s.getPropertyValue(p)) || 0;
  return { left: a.left - b.left - n("padding-left") - n("border-left-width"), right: b.right - a.right - n("padding-right") - n("border-right-width"), top: a.top - b.top - n("padding-top") - n("border-top-width"), bottom: b.bottom - a.bottom - n("padding-bottom") - n("border-bottom-width") };
}
const side = (a, b) => (Math.abs(a - b) < 2 ? 1 : Math.abs(a) < 2 ? 0 : Math.abs(b) < 2 ? 2 : -1);
/** Place in the parent as column and row, 0 to 2. Null: no room to move in that direction, -1: somewhere in between. */
export function spot() {
  const r = room(), at = start();
  if (!r || !at) return { x: null, y: null };
  const loose = at.free || lines(sel.el.parentElement);
  return { x: r.left + r.right > 2 && (loose || !/^inline/.test(styleOf().display)) ? side(r.left, r.right) : null, y: r.top + r.bottom > 2 && loose ? side(r.top, r.bottom) : null };
}
export function moveTo(x, y) {
  const can = spot(), r = room(), at = start();
  if (at?.free) return shift(at, can.x == null ? 0 : ((r.left + r.right) * x) / 2 - r.left, can.y == null ? 0 : ((r.top + r.bottom) * y) / 2 - r.top);
  const auto = (a, b, n) => ({ [a]: n === 0 ? "0px" : "auto", [b]: n === 2 ? "0px" : "auto" });
  setStyle({ ...(can.x == null ? {} : auto("margin-left", "margin-right", x)), ...(can.y == null ? {} : auto("margin-top", "margin-bottom", y)) });
}

export const CORNERS = ["top-left", "top-right", "bottom-left", "bottom-right"];
export function radius(corner) {
  const v = styleOf().getPropertyValue(`border-${corner}-radius`), n = parseFloat(v) || 0, s = size();
  return Math.min(/^[\d.]+%/.test(v) ? (n / 100) * Math.min(s.w, s.h) : n, 999);
}

/** Drag the selected element inside the site. Returns true from the click that ends a move, so that it does not count as a click. */
export function mountMove(doc, on) {
  let from = null, x = 0, y = 0, far = false, ended = false;
  doc.addEventListener("pointerdown", (e) => {
    ended = false;
    if (e.button || !on() || !sel.el?.contains(e.target)) return;
    if (!isFree()) return;
    from = start(); x = e.clientX; y = e.clientY; far = false;
    if (from) try { doc.documentElement.setPointerCapture(e.pointerId); } catch {}
  }, true);
  doc.addEventListener("pointermove", (e) => {
    if (!from) return;
    let dx = e.clientX - x, dy = e.clientY - y;
    if (!far) { if (Math.hypot(dx, dy) < 5) return; far = true; state.hold(true); }
    if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0);
    shift(from, dx, dy);
  }, true);
  const end = () => { if (from && far) { state.hold(false); ended = true; } from = null; };
  doc.addEventListener("pointerup", end, true);
  doc.addEventListener("pointercancel", end, true);
  return () => { const was = ended; ended = false; return was; };
}
