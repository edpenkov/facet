// Size and place of the selected element: what the handles on the page and the Position fields change.
import * as state from "./state.js";
import { sel, setStyle, styleOf, px, chosen, isMany } from "./target.js";
import { toast } from "./toast.js";
import * as canvas from "./canvas.js";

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
  if (!isFree() && (canvas.isCanvas() || canvas.isSized())) return canvas.resize(want);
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
  const s = styleOf(el), fixed = /absolute|fixed/.test(s.position);
  if (!fixed && (canvas.isCanvas() || canvas.isMoved(el))) return canvas.block(el) === el ? { loose: true, ...canvas.offset(el) } : null;
  if (s.position === "sticky") return null;
  return { free: fixed, x: px("left", el), y: px("top", el), right: px("right", el), bottom: px("bottom", el) };
}
/** Move by a distance from that place. Others on the page stay where they are. */
export function shift(from, dx, dy, el = sel.el) {
  dx = Math.round(dx); dy = Math.round(dy);
  if (from.loose) return canvas.put(from.x + dx, from.y + dy, el);
  const tw = el.dataset.tw, moved = (prop) => state.all().some((e) => e.prop === prop && e.tw === tw);
  if (from.free) return setStyle({ ...(dx || moved("left") ? { left: `${from.x + dx}px`, right: `${from.right - dx}px` } : {}), ...(dy || moved("top") ? { top: `${from.y + dy}px`, bottom: `${from.bottom - dy}px` } : {}) }, {}, el);
  const x = from.x + dx, y = from.y + dy, fresh = styleOf(el).position === "static" || state.all().some((e) => e.prop === "position" && e.tw === tw && e.from === "static");
  const v = (n) => (fresh && !n ? "auto" : `${n}px`);
  setStyle({ position: fresh && !x && !y ? "static" : "relative", left: v(x), top: v(y) }, {}, el);
}
/** What is selected, without what sits inside something else that is selected: it goes along by itself. */
const tops = () => { const all = chosen(); return all.filter((el) => !all.some((n) => n !== el && n.contains(el))); };
/** Everything selected that can be moved now, with where it is. Without the canvas only what is positioned freely. */
export const startAll = () => tops().filter((el) => canvas.isCanvas() || isFree(el)).map((el) => ({ el, at: start(el) })).filter((m) => m.at);
/** Move all of it by the same distance, as one change. */
export const shiftAll = (list, dx, dy) => state.together(() => list.forEach((m) => shift(m.at, dx, dy, m.el)));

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
  const loose = at.free || at.loose || lines(sel.el.parentElement);
  return { x: r.left + r.right > 2 && (loose || !/^inline/.test(styleOf().display)) ? side(r.left, r.right) : null, y: r.top + r.bottom > 2 && loose ? side(r.top, r.bottom) : null };
}
export function moveTo(x, y) {
  const can = spot(), r = room(), at = start();
  if (at?.free || at?.loose) return shift(at, can.x == null ? 0 : ((r.left + r.right) * x) / 2 - r.left, can.y == null ? 0 : ((r.top + r.bottom) * y) / 2 - r.top);
  const auto = (a, b, n) => ({ [a]: n === 0 ? "0px" : "auto", [b]: n === 2 ? "0px" : "auto" });
  setStyle({ ...(can.x == null ? {} : auto("margin-left", "margin-right", x)), ...(can.y == null ? {} : auto("margin-top", "margin-bottom", y)) });
}

export const CORNERS = ["top-left", "top-right", "bottom-left", "bottom-right"];
export function radius(corner) {
  const v = styleOf().getPropertyValue(`border-${corner}-radius`), n = parseFloat(v) || 0, s = size();
  return Math.min(/^[\d.]+%/.test(v) ? (n / 100) * Math.min(s.w, s.h) : n, 999);
}

/** Drag what is selected inside the site. On the canvas anything can be dragged right away: begin(el, more) selects it, with Shift together with the rest. Returns true from the click that ends a move, so that it does not count as a click. */
export function mountMove(doc, on, begin) {
  let el = null, list = null, box = null, stick = null, x = 0, y = 0, ended = false;
  const drop = () => { if (list) { state.hold(false); canvas.setMoving(false); ended = true; } el = list = null; };
  doc.addEventListener("pointerdown", (e) => {
    ended = false; el = list = null;
    if (e.button || !on()) return;
    const mine = chosen().find((n) => n.contains(e.target));
    el = mine || (canvas.isCanvas() ? e.target.closest?.("[data-tw]") : null);
    if (canvas.isCanvas() && !(mine && isMany())) el = canvas.block(el);
    if (el && !canvas.isCanvas() && !isMany() && !isFree()) el = null;
    x = e.clientX; y = e.clientY;
  }, true);
  doc.addEventListener("pointermove", (e) => {
    if (!el) return;
    let dx = e.clientX - x, dy = e.clientY - y;
    if (!list) {
      if (Math.hypot(dx, dy) < 5) return;
      if (!chosen().includes(el)) begin(el, e.shiftKey);
      const can = startAll();
      if (can.length < tops().length && !canvas.isCanvas()) { el = null; ended = true; return toast("Switch on Canvas in the top bar to move these together."); }
      if (!can.length) { el = null; return; }
      const loose = can.some((m) => m.at.loose);
      list = can; state.hold(true); canvas.setMoving(loose); box = loose && canvas.boxAround(can.map((m) => m.el)); stick = canvas.sticky();
      try { doc.documentElement.setPointerCapture(e.pointerId); } catch {}
    }
    const lock = e.shiftKey && (Math.abs(dx) > Math.abs(dy) ? "y" : "x");
    if (lock === "y") dy = 0; else if (lock) dx = 0;
    if (box) [dx, dy] = stick(dx, dy, (a, b) => canvas.snap(sel.el, box, a, b, lock), lock);
    shiftAll(list, dx, dy);
  }, true);
  doc.addEventListener("pointerup", drop, true);
  doc.addEventListener("pointercancel", drop, true);
  return () => { const was = ended; ended = false; return was; };
}
