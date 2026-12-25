// The site runs in an iframe of the same page, so mobile really is 390px wide and real media queries fire.
import { site } from "../generated/site.js";
export const frame = { el: null, win: null, doc: null, scale: 1, mode: "desktop", ready: false, zoom: 1, pan: 0, usual: 0 };
export const SIZES = { desktop: site.desktop, mobile: site.mobile };
export const BREAKPOINT = site.breakpoint;

export function fit(stage) {
  const pad = frame.mode === "mobile" ? 24 : 0;
  const W = stage.clientWidth, H = stage.clientHeight - pad * 2, w = SIZES[frame.mode];
  if (!W || !H) return;
  const base = Math.min(1, W / w);
  frame.scale = base * frame.zoom;
  frame.usual = frame.mode === "mobile" ? Math.min(844, H) : H / base;
  const height = frame.zoom === 1 ? frame.usual : H / frame.scale, full = w * frame.scale;
  frame.pan = full > W ? Math.min(0, Math.max(W - full, frame.pan)) : (W - full) / 2;
  Object.assign(frame.el.style, { width: `${w}px`, height: `${height}px`, transform: `scale(${frame.scale})`, left: `${frame.pan}px`, top: `${pad}px`, borderRadius: frame.mode === "mobile" ? "24px" : "0" });
}
/** Position of a node in stage coordinates. */
export function rect(el) {
  const r = el.getBoundingClientRect(), s = frame.scale, x = frame.el.offsetLeft, y = frame.el.offsetTop;
  return { x: x + r.left * s, y: y + r.top * s, w: r.width * s, h: r.height * s };
}
