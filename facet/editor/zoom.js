// Zoom of the page on the stage. The usual view fits the stage and shows nothing extra. frame.zoom counts from there, and the percentages on the screen are the real size: at 100% a pixel of the page is a pixel of the screen. Otherwise there are page pixels along the edges, and a control that slides out while Cmd or Ctrl is down.
import { drag, h, icon } from "./ui.js";
import { frame, fit, spot, place, move, both, pages, pageNow, pageOf, rect, SIZES, TOP, offset, baseOf, screenHeight, pageHeight, viewOf, setView } from "./frame.js";

const MIN = 0.1, MAX = 4, WIDE = 64; // room for the numbers on the left
const LEFT = 48; // how wide the left ruler is for the wheel. The top one is as tall as TOP
let stage, bar, chip, ruler, sig = "", at = "", room = () => [0, 0], seen = () => {}, picked = () => null;
const height = () => stage.clientHeight;
const base = () => baseOf(stage, frame.home);
const clamp = (z, b = base()) => Math.min(MAX / b, Math.max(MIN / b, z));

/** panels: the room they take on the left and on the right; changed: called when the view is another one; chosen: the selected element. */
export function mountZoom(el, panels, changed, chosen) {
  stage = el; room = panels; seen = changed; picked = chosen; at = ""; frame.zoom = 1; frame.pan = frame.lift = 0; frame.placed = false; frame.now = null; frame.home = frame.mode;
  const step = (k) => () => zoomTo(frame.zoom * k);
  chip = h("b");
  const track = h("div", { class: "zoomtrack", title: "Drag to zoom, double click for 100%", ondblclick: () => zoomTo(1 / base()), onpointerdown: (e) => { const r = track.getBoundingClientRect(), at = (m) => zoomTo((MAX * (MIN / MAX) ** Math.min(1, Math.max(0, (m.clientY - r.top) / r.height))) / base()); let moved = false; drag(e, (dx, dy, m) => { if (moved || Math.abs(dy) > 2) { moved = true; at(m); } }); } }, chip);
  bar = h("div", { class: "zoom", role: "group", "aria-label": "Zoom" }, h("button", { type: "button", class: "usual", title: "Fit the page to the window", onclick: usual }, "Fit"), h("button", { type: "button", class: "usual", title: "Actual size", onclick: actual }, "100%"), h("button", { type: "button", title: "Zoom in", "aria-label": "Zoom in", onclick: step(1.25) }, icon("M8 4v8M4 8h8")), track, h("button", { type: "button", title: "Zoom out", "aria-label": "Zoom out", onclick: step(0.8) }, icon("M4 8h8")));
  ruler = h("canvas", { class: "ruling", "aria-hidden": "true" });
  stage.append(ruler, bar);
  stage.addEventListener("wheel", (e) => { const r = stage.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top, p = pages.find((o) => o.ready && x >= o.x && x <= o.x + SIZES[o.mode] * frame.scale && y >= o.y && y <= o.y + o.h * frame.scale); wheel(e, x, y, true, p, !p); }, { passive: false });
  show(); sig = ""; tick(el);
}
/** Ctrl or Cmd with the wheel, or a pinch, inside one page of the site. */
export function zoomIn(p) {
  p.win.addEventListener("wheel", (e) => wheel(e, p.x + e.clientX * frame.scale, p.y + e.clientY * frame.scale, false, p), { passive: false, capture: true });
  p.doc.head.addEventListener("load", () => freeze(p), true); // styles that come later
  freeze(p);
}
/** After the room or a page changed. */
export function refit() { fit(stage); show(); both(measure); }
/** The current page stands in its usual view. */
export const isUsual = () => frame.zoom === 1 && !frame.placed && frame.home === frame.mode;

/** The panels on the left cover the numbers. */
const from = (left) => Math.max(WIDE, left), free = (left, right) => Math.max(80, stage.clientWidth - from(left) - right);
/** The zoom at which the current page stands between the panels. */
export function zoomBetween(left, right) {
  const full = SIZES[frame.mode] * baseOf(stage, frame.mode);
  return Math.max(MIN, Math.min(1, free(left, right) / full));
}
const between = (left, right, scale) => from(left) + (free(left, right) - SIZES[frame.mode] * scale) / 2 - offset(frame.mode) * scale;
/** Back away from the page until it stands there. The same zoom as with the wheel, only in one move. */
export function zoomOut(left, right) {
  const zoom = zoomBetween(left, right);
  frame.home = frame.mode;
  glide(zoom, between(left, right, baseOf(stage, frame.mode) * zoom));
}
export function usual() { frame.home = frame.mode; glide(1, 0); }
/** A pixel of the page is a pixel of the screen. The selected element comes into the middle. */
export const isActual = () => Math.abs(frame.scale - 1) < 0.001;
export function actual() {
  const zoom = 1 / baseOf(stage, frame.mode), el = picked();
  if (el?.isConnected && frame.ready && pageOf(el) === pageNow()) { const r = rect(el); if (r.w || r.h) return travel(zoom, r); }
  if (Math.abs(zoom - 1) < 0.001) return usual();
  frame.home = frame.mode;
  glide(zoom, between(...room(), 1));
}
/** Bring the current page into view. In the usual view it gets its usual view, otherwise the size stays and only the place changes. */
export function slide(left, right) {
  const scale = frame.scale, own = baseOf(stage, frame.mode), zoom = clamp(scale / own, own);
  if (frame.zoom === 1 || Math.abs(zoom - 1) < 0.004) return usual();
  frame.home = frame.mode;
  glide(zoom, between(left, right, scale));
}

/** Where something of the size `size` that starts at `at` goes, so that it is in the middle of the room, but the page, `all` long, leaves no gap at its ends. */
export function middle(at, size, all, room) {
  const want = size > room ? 8 - at : (room - size) / 2 - at;
  return Math.min(0, Math.max(Math.min(0, room - all), want));
}
/** Go to 100% and take what is at r on the stage into the middle of the room between the panels. */
function travel(zoom, r) {
  const p = pageNow(), s = frame.scale, cut = !!viewOf(p.mode), start = p.win.scrollY, [left, right] = room(), w = SIZES[p.mode], tall = cut ? screenHeight(p.mode) : p.doc.documentElement.scrollHeight;
  const L = from(left), F = free(left, right), A = height() - TOP, scrolls = new Map(pages.map((o) => [o, o.ready ? o.win.scrollY : 0]));
  const x = w < F ? L + (F - w) / 2 : L + middle((r.x - p.x) / s, r.w / s, w, F), y = middle((r.y - p.top) / s + (cut ? 0 : start), r.h / s, tall, A);
  const a = { scale: s, pan: frame.pan, y: spot(p).y }, b = { scale: 1, pan: x - offset(p.mode), y };
  frame.home = p.mode; frame.zoom = zoom; frame.placed = true;
  const end = () => { frame.now = null; fit(stage); place(stage, b.pan, b.y, p, scrolls); show(); document.dispatchEvent(new Event("facet:sync")); };
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return end();
  // On the way the page is moved and not scrolled, because it could not scroll far enough before it has its last size.
  const kept = cut ? 0 : Math.min(start, -y);
  if (!cut) for (const o of pages) if (o.ready && !viewOf(o.mode)) o.win.scrollTo({ top: scrolls.get(o) + kept - start, behavior: "instant" });
  const t0 = performance.now(), at = frame.now = { scale: a.scale, pan: a.pan, lift: a.y + kept * a.scale, low: Math.min(a.scale, 1) };
  const step = () => {
    if (frame.now !== at || !stage.isConnected) return;
    const q = Math.min(1, (performance.now() - t0) / 240), k = 1 - (1 - q) ** 3;
    if (q === 1) return end();
    at.scale = a.scale + (b.scale - a.scale) * k; at.pan = a.pan + (b.pan - a.pan) * k; at.lift = a.y + (b.y - a.y) * k + kept * at.scale;
    fit(stage); requestAnimationFrame(step);
  };
  step();
}

/** Cut a page to its screen or let it run on. In the usual view everything stays in sight, otherwise the size stays unless the screen would not fit. */
export function setShown(mode, view) {
  const before = isUsual(), s = frame.scale, mid = frame.pan + (offset(frame.mode) + SIZES[frame.mode] / 2) * s;
  setView(mode, view);
  if (before) return glide(1, 0);
  const next = view ? Math.min(s, (height() - TOP - 16) / screenHeight(mode)) : s;
  glide(clamp(next / base()), mid - (offset(frame.mode) + SIZES[frame.mode] / 2) * next);
}

function glide(zoom, pan) {
  const a = { scale: frame.scale, pan: frame.pan, lift: frame.lift };
  frame.now = null; frame.placed = false; frame.zoom = zoom; frame.pan = pan;
  refit(); document.dispatchEvent(new Event("facet:sync"));
  const b = { scale: frame.scale, pan: frame.pan }, t0 = performance.now();
  if ((a.scale === b.scale && a.pan === b.pan && !a.lift) || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  // The pages are as tall as the smallest step needs all the way, so they are laid out only at both ends.
  const at = frame.now = { ...a, low: Math.min(a.scale, b.scale) };
  const step = () => {
    if (frame.now !== at || !stage.isConnected) return;
    const p = Math.min(1, (performance.now() - t0) / 240), k = 1 - (1 - p) ** 3;
    at.scale = a.scale + (b.scale - a.scale) * k; at.pan = a.pan + (b.pan - a.pan) * k; at.lift = a.lift * (1 - k);
    if (p === 1) { frame.now = null; frame.pan = b.pan; } else requestAnimationFrame(step);
    fit(stage);
  };
  step();
}

/** The control is in view while Cmd is down, for a moment after a pinch, and as long as the pointer is on it. */
let keyDown = false, rest = 0;
export function showMeter(on) { if (on === keyDown) return; keyDown = on; clearTimeout(rest); stage?.classList.toggle("metered", on); }
function glimpse() { clearTimeout(rest); stage.classList.add("metered"); rest = setTimeout(() => { if (!keyDown) stage?.classList.remove("metered"); }, 900); }

/** outside: the site itself does not get the wheel; beside: it is not over a page at all. */
function wheel(e, x, y, outside, p = pageNow(), beside = false) {
  if (!p.ready) return;
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault(); e.stopPropagation(); glimpse();
    const d = Math.max(-60, Math.min(60, e.deltaY)) * (e.deltaMode === 1 ? 16 : 1);
    return zoomTo(frame.zoom * Math.exp(-d * 0.006), x, y, p);
  }
  // Over the rulers the wheel moves the canvas, also where a page lies under them.
  if (y < TOP || (!isUsual() && x < LEFT)) { e.preventDefault(); e.stopPropagation(); return move(stage, -e.deltaX, -e.deltaY); }
  // Pages that were moved up or down first come back to their place, then they scroll again.
  const cut = viewOf(p.mode);
  if (!cut && frame.lift < 0 && e.deltaY < 0) { e.preventDefault(); e.stopPropagation(); return move(stage, -e.deltaX, Math.min(-frame.lift, -e.deltaY)); }
  if (cut ? beside && !isUsual() : frame.lift * e.deltaY > 0) { e.preventDefault(); e.stopPropagation(); const s = spot(p); return place(stage, s.x - e.deltaX, s.y - e.deltaY, p); }
  // A page scrolls itself. Sideways both move on the stage, and beside them the wheel still scrolls the current one.
  if (e.deltaX && (outside || frame.zoom !== 1 || frame.placed)) {
    const first = isUsual();
    if (frame.zoom === 1) frame.placed = true;
    frame.now = null; frame.pan -= e.deltaX; fit(stage);
    if (first) document.dispatchEvent(new Event("facet:sync"));
  }
  if (outside) p.win.scrollBy({ top: e.deltaY / frame.scale, behavior: "instant" });
}

/** Zoom and keep the same point of the page under x, y. Passing the usual view or 100% stops there, so that both are easy to get back to. */
export function zoomTo(z, x = stage.clientWidth / 2, y = height() / 2, p = pageNow()) {
  const was = frame.zoom;
  z = clamp(z);
  const real = isActual(), one = 1 / base();
  for (const stop of was < z ? [Math.min(1, one), Math.max(1, one)] : [Math.max(1, one), Math.min(1, one)]) if ((was < stop && z > stop) || (was > stop && z < stop) || Math.abs(z / stop - 1) < 0.004) { z = stop; break; }
  if (z === was || !p.ready) return;
  frame.now = null;
  const px = (x - frame.pan) / frame.scale, cut = viewOf(p.mode), py = cut ? (y - p.top) / frame.scale : (y - p.y) / frame.scale + p.win.scrollY;
  const from = new Map(pages.map((o) => [o, o.ready ? o.win.scrollY : 0]));
  frame.zoom = z;
  if (z === 1) frame.placed = p.mode !== frame.home; // over the other page the view does not jump away
  fit(stage);
  const pan = x - px * frame.scale;
  if (frame.placed) place(stage, pan, y - TOP - py * frame.scale, p, from);
  else if (cut) { if (z !== 1) place(stage, pan, y - TOP - py * frame.scale, p); }
  else { frame.pan = pan; fit(stage); p.win.scrollTo({ top: py - (y - p.y) / frame.scale, behavior: "instant" }); }
  show();
  if ((was === 1) !== (z === 1) || real !== isActual()) document.dispatchEvent(new Event("facet:sync"));
}

function show() {
  const on = frame.zoom !== 1;
  stage.classList.toggle("zoomed", on);
  const n = String(Math.round(frame.scale * 100));
  chip.replaceChildren(h("i", {}, "0".repeat(Math.max(0, 3 - n.length))), `${n}%`);
  chip.style.top = `${(Math.log(MAX / frame.scale) / Math.log(MAX / MIN)) * 100}%`;
}

/** The first round step in page pixels that is at least so wide on the screen. */
export const stepFor = (scale, least) => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((s) => s * scale >= least) || 10000;

/** Rulers without a background: ticks along the top and the left edge and loose numbers beside them, in pixels of the current page. The usual view has none. */
function tick(el) {
  if (el !== stage || !el.isConnected) return;
  requestAnimationFrame(() => tick(el));
  const now = [frame.scale, frame.placed, frame.home, frame.mode, el.clientWidth, el.clientHeight].join();
  if (now !== at) { at = now; seen(); }
  const on = !isUsual() && !!frame.win && frame.ready;
  if (el.classList.contains("ruled") !== on) el.classList.toggle("ruled", on);
  if (!on) return;
  const s = frame.scale, x0 = frame.x, y0 = frame.y - frame.win.scrollY * s, W = el.clientWidth, H = height(), end = frame.doc.documentElement.scrollHeight;
  // The names and sizes of the pages may stand in the upper ruler, so the numbers under them are left out.
  const names = [...el.querySelectorAll(".size")].filter((n) => n.offsetTop < 24 && n.offsetTop > -24).map((n) => [n.offsetLeft, n.offsetLeft + n.offsetWidth]);
  const next = [x0, y0, s, W, H, end, SIZES[frame.mode], names].join();
  if (next === sig) return;
  sig = next;
  const dpr = devicePixelRatio || 1, c = ruler.getContext("2d");
  if (ruler.width !== Math.round(W * dpr) || ruler.height !== Math.round(H * dpr)) { ruler.width = Math.round(W * dpr); ruler.height = Math.round(H * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  // A long tick for every step, a short one halfway.
  const half = stepFor(s, 60) / 2, marks = (zero, size, draw) => { for (let n = Math.ceil(-zero / s / half); zero + n * half * s <= size; n++) { const main = n % 2 === 0; c.fillStyle = main ? "#8d9191" : "#565656"; draw(Math.round(zero + n * half * s), main ? 6 : 3); } };
  marks(x0, W, (x, long) => c.fillRect(x, 0, 1, long));
  marks(y0, H, (y, long) => c.fillRect(0, y, long, 1));
  const big = stepFor(s, 120), numbers = (zero, size, last, draw) => { for (let v = Math.max(0, Math.ceil(-zero / s / big)) * big; v <= last && zero + v * s < size; v += big) draw(v >= 1000 ? `${v / 1000}K` : String(v), zero + v * s); };
  c.font = `400 10.5px ${getComputedStyle(el).fontFamily}`; c.textBaseline = "middle"; c.fillStyle = "#6a6a6a";
  numbers(y0, H, end, (text, y) => { if (y > TOP) c.fillText(text, 12, y); });
  c.textAlign = "center";
  numbers(x0, W, SIZES[frame.mode], (text, x) => { const w = c.measureText(text).width / 2 + 6; if (x - w > 0 && !names.some(([a, b]) => x + w > a && x - w < b)) c.fillText(text, x, 16); });
  c.textAlign = "left";
}

/** The frame is as tall as the stage needs, not as a screen, and parts that are as tall as the screen would grow with it. So vh means the height of the screen that is written above the page. */
const UNIT = /(\d*\.?\d+)[sld]?vh\b/g, done = new WeakSet();
export function freeze(p) {
  if (!p.doc?.head) return;
  const walk = (rules) => { for (const r of rules) {
    if (r.style && !done.has(r.style)) {
      done.add(r.style);
      for (const name of [...r.style]) { const v = r.style.getPropertyValue(name); if (v.search(UNIT) >= 0) r.style.setProperty(name, v.replace(UNIT, (_, n) => `calc(${n} * var(--facet-vh, 1vh))`), r.style.getPropertyPriority(name)); }
    }
    if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of p.doc.styleSheets) if (s.ownerNode?.id !== "facet-vh") { try { walk(s.cssRules); } catch {} }
  measure(p);
}
function measure(p) {
  let tag = p.doc.getElementById("facet-vh");
  if (!tag) { tag = p.doc.createElement("style"); tag.id = "facet-vh"; p.doc.head.append(tag); }
  const css = `:root{--facet-vh:${pageHeight(p.mode) / 100}px}`;
  if (tag.textContent !== css) tag.textContent = css;
}
