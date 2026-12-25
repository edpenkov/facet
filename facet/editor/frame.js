// The site runs in an iframe of the same page, so mobile really is 390px wide and real media queries fire.
import { site } from "../generated/site.js";
export const frame = { el: null, win: null, doc: null, scale: 1, mode: "desktop", ready: false };
export const SIZES = { desktop: site.desktop, mobile: site.mobile };
export const BREAKPOINT = site.breakpoint;

export function fit(stage) {
  const pad = frame.mode === "mobile" ? 24 : 0;
  const W = stage.clientWidth, H = stage.clientHeight - pad * 2, w = SIZES[frame.mode];
  if (!W || !H) return;
  frame.scale = Math.min(1, W / w);
  const height = frame.mode === "mobile" ? Math.min(844, H) : H / frame.scale;
  Object.assign(frame.el.style, { width: `${w}px`, height: `${height}px`, transform: `scale(${frame.scale})`, left: `${Math.max(0, (W - w * frame.scale) / 2)}px`, top: `${pad}px`, borderRadius: frame.mode === "mobile" ? "24px" : "0" });
}
/** Position of a node in stage coordinates. */
export function rect(el) {
  const r = el.getBoundingClientRect(), s = frame.scale, x = frame.el.offsetLeft, y = frame.el.offsetTop;
  return { x: x + r.left * s, y: y + r.top * s, w: r.width * s, h: r.height * s };
}
