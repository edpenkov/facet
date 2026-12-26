// The site twice, side by side: each page is an iframe with its own width, so real media queries fire. One of them is current: that is the one `frame` stands for and the panels talk about.
import { site } from "../generated/site.js";
import { heightFor, allowed, chromeFor } from "./screens.js";

export const SIZES = { desktop: site.desktop, mobile: site.mobile };
export const BREAKPOINT = site.breakpoint;
for (const m in SIZES) try { const w = +localStorage.getItem(`facet:width-${m}`); if (w) SIZES[m] = allowed(m, w, BREAKPOINT); } catch {}
export function setWidth(mode, w) { SIZES[mode] = allowed(mode, w, BREAKPOINT); try { localStorage.setItem(`facet:width-${mode}`, SIZES[mode]); } catch {} }
export const screenHeight = (mode) => heightFor(mode, SIZES[mode]);

/** How a page is shown: "" as long as the stage, "screen" cut to the height of its screen, "browser" the same with the bars of a browser in it. */
const views = { desktop: "", mobile: "" };
for (const m in views) try { const v = localStorage.getItem(`facet:view-${m}`); if (v === "screen" || v === "browser") views[m] = v; } catch {}
export const viewOf = (mode) => views[mode];
export function setView(mode, v) { views[mode] = v; try { localStorage.setItem(`facet:view-${mode}`, v); } catch {} }
export const barsOf = (mode) => (views[mode] === "browser" ? chromeFor(mode, SIZES[mode]) : { top: 0, bottom: 0 });
/** What is left of the screen for the site. This is what vh means there. */
export const pageHeight = (mode) => { const b = barsOf(mode); return screenHeight(mode) - b.top - b.bottom; };

// x, y: the top left corner on the stage; top: where its screen starts, the bars of the browser included; h: its height in page pixels; settled: React has started, so attributes may be added
const page = (mode) => ({ mode, el: null, win: null, doc: null, ready: false, settled: false, x: 0, y: 0, top: 0, h: 0 });
export const pages = [page("desktop"), page("mobile")];
let current = pages[0];
/** For a site that is made for one kind of screen: the other page is left out. Call it before the editor opens. */
export function only(mode) { const p = pages.find((x) => x.mode === mode); if (p) { pages.splice(0, pages.length, p); current = p; } }
export const isSingle = () => pages.length === 1;
/** pan and lift: where both pages stand; placed: moved there by hand; home: whose usual view zoom 1 means; now: a step on the way to another view. */
export const frame = { scale: 1, zoom: 1, pan: 0, lift: 0, placed: false, home: "desktop", now: null, get mode() { return current.mode; }, set mode(m) { current = pages.find((p) => p.mode === m); } };
for (const k of ["el", "win", "doc", "ready", "settled", "x", "y"]) Object.defineProperty(frame, k, { get: () => current[k], set: (v) => { current[k] = v; }, enumerable: true });
export const pageNow = () => current;
export const pageOf = (el) => pages.find((p) => p.doc === el.ownerDocument) || current;
/** Do the same on both pages. While it runs, `frame` is the page it runs on, so it must not wait for anything. */
export function both(fn) { const was = current; try { for (const p of pages) if (p.ready) { current = p; fn(p); } } finally { current = was; } }

const GAP = 64, PEEK = 88; // between the pages in page pixels, and how much room beside the desktop shows that there is a phone
const KEEP = 80; // px that always stay in view
export const TOP = 32; // room for the sizes above
export const offset = (mode) => (mode === "mobile" && !isSingle() ? SIZES.desktop + GAP : 0);
const whole = () => (isSingle() ? SIZES[pages[0].mode] : offset("mobile") + SIZES.mobile);
/** The scale of the usual view of a page, zoom 1. A page that is cut to its screen is seen whole. The timeline counts also while it is away, so that nothing jumps when it comes back. */
export function baseOf(stage, mode) {
  const cut = pages.filter((p) => views[p.mode]).map((p) => screenHeight(p.mode)), tall = cut.length && stage.clientHeight + (parseFloat(getComputedStyle(stage).marginBottom) || 0) - TOP - 16;
  return Math.max(0.05, Math.min(1, (stage.clientWidth - (mode === "mobile" || isSingle() ? 0 : PEEK)) / SIZES[mode], ...cut.map((n) => tall / n)));
}
function homePan(W) {
  const all = whole() * frame.scale;
  if (all <= W) return (W - all) / 2;
  return frame.home === "mobile" ? (W - SIZES.mobile * frame.scale) / 2 - offset("mobile") * frame.scale : 0;
}
export function fit(stage) {
  const W = stage.clientWidth, H = stage.clientHeight - TOP, at = frame.now;
  if (!W || H <= 0) return;
  frame.scale = at ? at.scale : baseOf(stage, frame.home) * frame.zoom;
  const s = frame.scale, height = Math.ceil(H / (at ? at.low : s));
  // What a page without an end still has below its top edge. That much of it can be moved up past the stage.
  const rest = (p) => (p.ready && (at ? at.lift : frame.lift) < 0 ? Math.max(height, p.doc.documentElement.scrollHeight - p.win.scrollY) : height);
  const left = new Map(pages.map((p) => [p, views[p.mode] ? screenHeight(p.mode) : rest(p)])), most = Math.max(...left.values());
  const within = (v, lo, hi) => Math.min(Math.max(lo, hi), Math.max(Math.min(lo, hi), v));
  if (at) { frame.pan = at.pan; frame.lift = at.lift; }
  else {
    frame.pan = frame.zoom === 1 && !frame.placed ? homePan(W) : within(frame.pan, KEEP - whole() * s, W - KEEP);
    frame.lift = frame.placed ? within(frame.lift, KEEP - most * s, H - KEEP) : 0;
  }
  for (const p of pages) {
    p.x = Math.round(frame.pan + offset(p.mode) * s); p.top = Math.round(TOP + frame.lift);
    p.y = p.top + Math.round(barsOf(p.mode).top * s); p.h = views[p.mode] ? pageHeight(p.mode) : height;
    // It grows in large steps, because each one lays the site out again.
    if (!views[p.mode] && frame.lift < 0) p.h = Math.min(left.get(p), height * (1 + Math.ceil(-frame.lift / s / height)));
    if (p.el) Object.assign(p.el.style, { width: `${SIZES[p.mode]}px`, height: `${p.h}px`, transform: `scale(${s})`, left: `${p.x}px`, top: `${p.y}px` });
  }
}
/** Where the top left corner of everything is, counted from the usual place, with the scrolling of one page. A page cut to its screen is moved as a whole and keeps its scrolling. */
export const spot = (p = current) => ({ x: frame.pan, y: frame.lift - (views[p.mode] ? 0 : p.win.scrollY * frame.scale) });
/** Move the canvas with both pages on it. Nothing scrolls inside them. */
export function move(stage, dx, dy) {
  const first = !frame.placed;
  frame.now = null; frame.placed = true; frame.pan += dx; frame.lift += dy;
  fit(stage);
  if (first) document.dispatchEvent(new Event("facet:sync"));
}
/** Move that corner. Up and down the page scrolls as far as it can, and from there on everything moves as a whole. from: scrolling of all pages at the start, so that the other page goes along. */
export function place(stage, x, y, p = current, from = null) {
  frame.now = null; frame.placed = true;
  if (views[p.mode]) { frame.pan = x; frame.lift = y; return fit(stage); }
  const most = Math.max(0, p.doc.documentElement.scrollHeight - Math.min(p.win.innerHeight, Math.ceil((stage.clientHeight - TOP) / frame.scale))) * frame.scale, scroll = Math.min(most, Math.max(0, -y)), top = scroll / frame.scale;
  frame.pan = x; frame.lift = y + scroll;
  fit(stage);
  p.win.scrollTo({ top, behavior: "instant" });
  if (from) for (const o of pages) if (o !== p && o.ready && !views[o.mode]) o.win.scrollTo({ top: from.get(o) + top - from.get(p), behavior: "instant" });
}
/** Position of a node of either page in stage coordinates. */
export function rect(el) {
  const r = el.getBoundingClientRect(), s = frame.scale, { x, y } = pageOf(el);
  return { x: x + r.left * s, y: y + r.top * s, w: r.width * s, h: r.height * s };
}
