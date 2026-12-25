// Zoom of the page on the stage. 100% is the usual view and shows nothing extra. Otherwise there is a control and a ruler in page pixels on the right.
import { drag, h, icon } from "./ui.js";
import { frame, fit } from "./frame.js";

const MIN = 0.1, MAX = 4, WIDE = 46;
let stage, bar, chip, ruler, line, tip, running = false, sig = "", over = null;
const height = () => stage.clientHeight;
const clamp = (z) => Math.min(MAX, Math.max(MIN, z));

export function mountZoom(el) {
  stage = el; frame.zoom = 1; frame.pan = 0; running = false; over = null;
  const step = (k) => () => zoomTo(frame.zoom * k);
  chip = h("b");
  const track = h("div", { class: "zoomtrack", title: "Drag to zoom, double click for 100%", ondblclick: () => zoomTo(1), onpointerdown: (e) => { const r = track.getBoundingClientRect(), at = (m) => zoomTo(MAX * (MIN / MAX) ** Math.min(1, Math.max(0, (m.clientY - r.top) / r.height))); let moved = false; drag(e, (dx, dy, m) => { if (moved || Math.abs(dy) > 2) { moved = true; at(m); } }); } }, chip);
  bar = h("div", { class: "zoom", role: "group", "aria-label": "Zoom" }, h("button", { type: "button", class: "usual", title: "Back to the usual view", onclick: () => zoomTo(1) }, "100%"), h("button", { type: "button", title: "Zoom in", "aria-label": "Zoom in", onclick: step(1.25) }, icon("M8 4v8M4 8h8")), track, h("button", { type: "button", title: "Zoom out", "aria-label": "Zoom out", onclick: step(0.8) }, icon("M4 8h8")));
  ruler = h("canvas", { class: "ruling", "aria-hidden": "true", onpointermove: (e) => { over = e.clientY - ruler.getBoundingClientRect().top; }, onpointerleave: () => { over = null; } });
  tip = h("b"); line = h("div", { class: "rulerline", "aria-hidden": "true" }, tip);
  stage.append(ruler, line, bar);
  stage.addEventListener("wheel", (e) => { const r = stage.getBoundingClientRect(); wheel(e, e.clientX - r.left, e.clientY - r.top, true); }, { passive: false });
  show();
}
/** Ctrl or Cmd with the wheel, or a pinch, inside the site. */
export function zoomIn(win) {
  win.addEventListener("wheel", (e) => wheel(e, frame.el.offsetLeft + e.clientX * frame.scale, frame.el.offsetTop + e.clientY * frame.scale, false), { passive: false, capture: true });
  freeze();
}
export const resetZoom = () => { frame.zoom = 1; frame.pan = 0; show(); freeze(); };

function wheel(e, x, y, outside) {
  if (!frame.ready) return;
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault(); e.stopPropagation();
    const d = Math.max(-60, Math.min(60, e.deltaY)) * (e.deltaMode === 1 ? 16 : 1);
    return zoomTo(frame.zoom * Math.exp(-d * 0.006), x, y);
  }
  // The page scrolls itself. Sideways it moves on the stage, and beside the page the wheel still scrolls it.
  if (e.deltaX && frame.el.offsetWidth * frame.scale > stage.clientWidth + 1) { frame.pan -= e.deltaX; fit(stage); }
  if (outside && frame.zoom !== 1) frame.win.scrollBy({ top: e.deltaY / frame.scale, behavior: "instant" });
}

/** Zoom and keep the same point of the page under x, y. Passing 100% stops there, so that the usual view is easy to get back to. */
export function zoomTo(z, x = stage.clientWidth / 2, y = height() / 2) {
  const was = frame.zoom;
  z = clamp(z);
  if ((was < 1 && z > 1) || (was > 1 && z < 1) || Math.abs(z - 1) < 0.004) z = 1;
  if (z === was) return;
  const px = (x - frame.el.offsetLeft) / frame.scale, py = (y - frame.el.offsetTop) / frame.scale + frame.win.scrollY;
  frame.zoom = z;
  freeze();
  fit(stage);
  frame.pan = x - px * frame.scale;
  fit(stage);
  frame.win.scrollTo({ top: py - (y - frame.el.offsetTop) / frame.scale, behavior: "instant" });
  show();
}

function show() {
  const on = frame.zoom !== 1;
  stage.classList.toggle("zoomed", on);
  chip.textContent = `${String(Math.round(frame.zoom * 100)).padStart(3, "0")}%`;
  chip.style.top = `${(Math.log(MAX / frame.zoom) / Math.log(MAX / MIN)) * 100}%`;
  if (on && !running) { running = true; sig = ""; tick(); }
}

function tick() {
  if (frame.zoom === 1 || !stage.isConnected) { running = false; return; }
  requestAnimationFrame(tick);
  if (!frame.win || !frame.ready) return;
  const y0 = frame.el.offsetTop - frame.win.scrollY * frame.scale, H = height(), end = frame.doc.documentElement.scrollHeight;
  const next = [y0, frame.scale, H, end, over].join();
  if (next === sig) return;
  sig = next;
  const dpr = devicePixelRatio || 1, c = ruler.getContext("2d");
  if (ruler.width !== WIDE * dpr || ruler.height !== H * dpr) { ruler.width = WIDE * dpr; ruler.height = H * dpr; ruler.style.height = `${H}px`; }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, WIDE, H);
  const big = [50, 100, 200, 500, 1000, 2000, 5000].find((s) => s * frame.scale >= 56) || 10000, small = big / 5;
  c.font = `400 9px ${getComputedStyle(stage).fontFamily}`; c.textAlign = "right"; c.textBaseline = "middle";
  for (let n = Math.max(0, Math.ceil(-y0 / frame.scale / small)); n * small <= end; n++) {
    const v = n * small, y = Math.round(y0 + v * frame.scale) + 0.5, main = n % 5 === 0;
    if (y > H) break;
    c.strokeStyle = main ? "#8d9191" : "#3c3c3c"; c.beginPath(); c.moveTo(WIDE - (main ? 8 : 4), y); c.lineTo(WIDE, y); c.stroke();
    if (main && (over == null || Math.abs(over - y) > 12)) { c.fillStyle = "#8d9191"; c.fillText(v >= 1000 ? `${v / 1000}K` : String(v), WIDE - 12, Math.max(6, y)); }
  }
  const at = over == null ? -1 : Math.round((over - y0) / frame.scale);
  line.hidden = at < 0 || at > end;
  if (!line.hidden) { line.style.top = `${over}px`; tip.textContent = `${at} px`; }
}

/** The frame gets taller when the page is small, and parts that are as tall as the screen would grow with it. So while zoomed, vh means the usual height. */
const UNIT = /(\d*\.?\d+)[sld]?vh\b/g, kept = new Map();
function freeze() {
  if (frame.zoom === 1) {
    for (const [style, props] of kept) for (const [p, v, how] of props) style.setProperty(p, v, how);
    return kept.clear();
  }
  const walk = (rules) => { for (const r of rules) {
    if (r.style && !kept.has(r.style)) {
      const props = [...r.style].map((p) => [p, r.style.getPropertyValue(p), r.style.getPropertyPriority(p)]).filter(([, v]) => v.search(UNIT) >= 0);
      if (props.length) { kept.set(r.style, props); for (const [p, v, how] of props) r.style.setProperty(p, v.replace(UNIT, (_, n) => `calc(${n} * var(--facet-vh, 1vh))`), how); }
    }
    if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of frame.doc.styleSheets) if (s.ownerNode?.id !== "facet-vh") { try { walk(s.cssRules); } catch {} }
  let tag = frame.doc.getElementById("facet-vh");
  if (!tag) { tag = frame.doc.createElement("style"); tag.id = "facet-vh"; frame.doc.head.append(tag); }
  tag.textContent = `:root{--facet-vh:${frame.usual / 100}px}`;
}
