// One timeline for every engine. It only knows start, duration and ease.
// A thin bar is always at the bottom: play and drag through the motion there. It unfolds into the layers that move, one row each.
// An animation is a line between two diamonds. Its row opens, and the easing is shaped right there, along real time.
import { nameOf } from "./names.js";
import { iconOf } from "./icons.js";
import { overlay } from "./overlay.js";
import { rowsOf } from "./tracks.js";
import { edits, controlFor, h, drag, numberField, segmented, select, round, icon, syncAll } from "./ui.js";
import { frame } from "./frame.js";
import { sel, selectEl, same, isMany } from "./target.js";
import { engines, engineOf } from "./engines/index.js";
import { play } from "./sound.js";
import { livePeek, hidePeek } from "./peek.js";
import { FAMILIES, parse, build, toCss, bezier } from "./engines/ease.js";

const BAR = 40, RULER = 25, ROW = 27, OPEN = 158; // heights of the bar, the ruler, a row, and an animation that is open
const PAD = 14; // room before 0s, so that the first diamond is not cut
const SNAP = 10, HOLD = 1400; // how long the end of a motion stays in view
let host, tracks = [], activeId = null, session = null, time = 0, raf = 0, playing = false, looping = false, sig = "", stale = false, px = 1;
let ruler, grid, head, rowsEl, fitBtn, playBtn, clock, body, mini, loopBtn, unfolded = false;
let lines = [], openId = null, busy = false, zoom = 1, from = 0, wantFit = false; // zoom and from: the part of time in view
const closed = new Set(); // folded layers
const PLAY = "M5.5 4v8l6-4z", PAUSE = "M5 4h2v8H5zM9 4h2v8H9z", KEY = "facet:timeline";

export const tracksFor = (el) => {
  if (!el?.isConnected) return [];
  const els = [el, ...el.querySelectorAll("[data-tw]")], seen = new Set();
  return engines.flatMap((e) => e.tracks(els)).filter((t) => !seen.has(t.id) && seen.add(t.id)).slice(0, 120);
};
const total = () => Math.max(300, ...tracks.map((t) => t.start + t.duration + (t.tail || 0)));
const active = () => tracks.find((t) => t.id === activeId) || tracks[0];

/** first: a button to put before the ones for playing. */
export function mountTimeline(el, first) {
  host = el; sig = null; head = null; lines = [];
  playBtn = h("button", { type: "button", class: "play", title: "Play or pause, Space twice", "aria-label": "Play or pause", onclick: toggle }, icon(PLAY));
  loopBtn = h("button", { type: "button", class: "square", title: "Loop", "aria-label": "Loop", "aria-pressed": String(looping), onclick: () => { looping = !looping; loopBtn.setAttribute("aria-pressed", String(looping)); } }, icon("M4 9.5V7a2.5 2.5 0 0 1 2.5-2.5H13M11 2.5l2 2-2 2M12 6.5V9a2.5 2.5 0 0 1-2.5 2.5H3M5 13.5l-2-2 2-2"));
  clock = h("output", { title: "Now and total, in seconds" });
  mini = h("div", { class: "mini", onpointerdown: (e) => { if (!tracks.length) return; const box = mini.getBoundingClientRect(); scrub(e, (x) => ((x - box.left) / box.width) * total()); } });
  body = h("div", { class: "tlbody" });
  host.replaceChildren(h("div", { class: "tlbar", title: "Double click to fold or unfold the timeline", ondblclick: (e) => { if (!e.target.closest("button")) flip(); } }, first, playBtn, loopBtn, clock, mini), body);
  setUnfolded(sessionStorage.getItem(KEY) === "1", true);
  renderTimeline();
}
export function setUnfolded(on, quiet = false) {
  if (!quiet && on !== unfolded) play(on ? "open" : "close");
  if (on !== unfolded) wanted = null;
  unfolded = on;
  sessionStorage.setItem(KEY, on ? "1" : "");
  host.classList.toggle("open", on); body.inert = !on;
  sizeUp();
  if (on) requestAnimationFrame(refresh);
}
/** As high as the tracks need, but the curve always fits. Pulled by hand it stays lower, never higher than what there is to show. */
let wanted = null, pulling = false;
function limits() {
  const most = Math.round(innerHeight * 0.65), min = Math.min(most, BAR + RULER + ROW * 2 + OPEN);
  return { min, max: Math.min(most, Math.max(min, BAR + RULER + 10 + lines.reduce((n, r) => n + (r.id === openId && openId ? OPEN : ROW), 0))) };
}
function sizeUp() {
  if (pulling || !host) return;
  const { min, max } = limits();
  host.style.height = unfolded ? `${Math.max(min, Math.min(max, wanted ?? max))}px` : "";
}
const flip = () => { stop(); time = 0; drawHead(); setUnfolded(!unfolded); };
/** The upper edge: pull it up to open the timeline, down to close it. */
export function timelineEdge() {
  return h("div", { class: "pull up", title: "Drag to open or resize the timeline", ondblclick: flip, onpointerdown: (e) => {
    const from = host.offsetHeight, { min, max } = limits(), shell = host.parentNode;
    let now = from;
    drag(e, (_, dy) => {
      if (!pulling && Math.abs(dy) < 3) return;
      pulling = true; shell.classList.add("pulling");
      now = Math.max(BAR, Math.min(max, from - dy));
      if (!unfolded && now > BAR) setUnfolded(true);
      host.style.height = `${now}px`;
    }, () => {
      if (!pulling) return;
      pulling = false; shell.classList.remove("pulling");
      wanted = now >= max - 2 || now < min ? null : now;
      if (now < BAR + (min - BAR) / 3) setUnfolded(false); else sizeUp();
    });
  } });
}
export const hasMotion = () => tracks.length > 0;
let notch = -1;
/** Move the playhead with the pointer. */
function scrub(e, at) {
  if (playing) toggle();
  const go = (x) => { seek(at(x)); const n = Math.round(time / 50); if (n !== notch) { notch = n; play("tick"); } };
  go(e.clientX); drag(e, (_, __, m) => go(m.clientX));
}

function open() {
  if (session && !stale) return;
  stop(); stale = false;
  const parts = engines.map((e) => e.prepare(tracks.filter((t) => t.engine === e.id)));
  session = { seek: (t) => parts.forEach((p) => p.seek(t)), release: () => parts.forEach((p) => p.release()) };
}
export function stop() {
  cancelAnimationFrame(raf); playing = false;
  if (session) { session.release(); hidePeek(); }
  session = null;
  playBtn?.replaceChildren(icon(PLAY));
}
function seek(t) { open(); time = Math.max(0, Math.min(total(), t)); session.seek(time); drawHead(); livePeek(active(), tracks); }
export function toggle() {
  if (!tracks.length) return;
  if (playing) { cancelAnimationFrame(raf); playing = false; playBtn.replaceChildren(icon(PLAY)); return; }
  const from = time >= total() - 1 ? 0 : time;
  open(); playing = true;
  playBtn.replaceChildren(icon(PAUSE));
  let t0 = performance.now() - from;
  const step = (now) => {
    if (!playing) return;
    let t = now - t0;
    if (stale) { stop(); time = 0; return toggle(); }
    if (t >= total()) {
      if (looping) { t0 = now + 350; t = total(); } else { time = total(); session.seek(time); drawHead(); livePeek(active(), tracks); const mine = session; setTimeout(() => { if (!playing && session === mine) stop(); }, HOLD); playing = false; playBtn.replaceChildren(icon(PLAY)); return; }
    }
    if (t >= 0) { time = t; session.seek(t); drawHead(); livePeek(active(), tracks); }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

function drawHead() {
  const sec = (ms) => (ms / 1000).toFixed(2).padStart(5, "0"), now = sec(time), dim = now.match(/^0*(?=\d\.)/)[0];
  clock.replaceChildren(h("b", {}, dim), now.slice(dim.length), h("small", {}, ` / ${sec(tracks.length ? total() : 0)}`));
  mini.style.setProperty("--at", tracks.length ? time / total() : 0);
  if (head) head.style.transform = `translateX(${xOf(time)}px)`;
}

export function renderTimeline() {
  if (!host?.isConnected) return;
  const none = isMany() ? "Select one element to see its motion" : !sel.el && "Select something to see its motion";
  if (none) { if (sig === none) return; stop(); tracks = []; time = 0; sig = none; blank(none); return; }
  for (const e of engines) e.sync();
  const found = tracksFor(sel.el);
  if (busy) { tracks = tracks.map((t) => found.find((x) => x.id === t.id) || t); stale = !!session; return refresh(); } // rows stay as they are under the pointer
  tracks = found;
  const next = `${sel.tw}|${frame.mode}|${tracks.map((t) => t.id).join()}`;
  if (next !== sig) { stop(); time = 0; sig = next; layout(); } else if (session) stale = true;
  refresh();
}

function blank(text) {
  head = null; lines = []; openId = null;
  body.replaceChildren(h("p", { class: "empty" }, `${text}.`)); mini.replaceChildren(h("span", { class: "hint" }, text));
  sizeUp();
  playBtn.disabled = true; mini.classList.remove("live"); drawHead();
}
function layout() {
  head = null;
  if (!tracks.length) {
    blank("No motion here yet");
    body.replaceChildren(h("p", { class: "empty" }, "No motion on this element yet. To add some, drag the element into the chat and ask for it."));
    return;
  }
  if (!tracks.some((t) => t.id === activeId)) activeId = tracks[0].id;
  if (!tracks.some((t) => t.id === openId)) { openId = tracks.length < 3 ? tracks[0].id : null; zoom = 1; from = 0; wantFit = !!openId; }
  playBtn.disabled = false; mini.classList.add("live");
  ruler = h("div", { class: "ruler", title: "Drag to move through time. Ctrl and wheel to zoom", ondblclick: fitAll, onpointerdown: (e) => { const left = ruler.getBoundingClientRect().left; scrub(e, (x) => msAt(x - left)); } });
  fitBtn = h("button", { type: "button", class: "fit", title: "Show the whole motion", onclick: fitAll }, "Fit all");
  head = h("div", { class: "head" }); grid = h("div", { class: "grid" });
  rowsEl = h("div", { class: "rows" });
  const inner = h("div", { class: "tlin" }, h("div", { class: "tltop" }, h("div", { class: "corner" }, h("span", {}, "Layers"), h("small", {}, `${String(tracks.length).padStart(2, "0")} ${tracks.length === 1 ? "animation" : "animations"}`), fitBtn), ruler), rowsEl, h("div", { class: "headwrap" }, grid, head));
  body.replaceChildren(h("div", { class: "lanes", onpointerleave: () => overlay.hover(null) }, inner));
  body.firstChild.addEventListener("wheel", wheel, { passive: false });
  drawRows();
}

/* Time across the lanes. */
const xOf = (ms) => PAD + (ms - from) * px;
const msAt = (x) => (x - PAD) / px + from;
const laneWidth = () => ruler?.clientWidth || 400;
const fitPx = () => (laneWidth() - PAD) / (total() * 1.1);
function look(z, start) {
  zoom = Math.max(1, Math.min(60, z));
  from = Math.max(0, Math.min(total() * 1.1 * (1 - 1 / zoom), start));
}
function fitAll() { look(1, 0); refresh(); }
/** A short animation in a long sequence would be too narrow to shape, so it is brought closer. */
function closer(t) {
  const w = laneWidth(), k = fitPx();
  if (t.duration * px >= 180) return;
  const z = (w * 0.5) / (t.duration * k);
  look(z, t.start - (w * 0.2) / (k * Math.min(60, z)));
}
function wheel(e) {
  const x = e.clientX - ruler.getBoundingClientRect().left;
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault();
    const at = msAt(Math.max(PAD, x)), z = Math.max(1, Math.min(60, zoom * Math.exp(-e.deltaY * 0.01)));
    look(z, at - (Math.max(PAD, x) - PAD) / (fitPx() * z)); refresh();
  } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); look(zoom, from + e.deltaX / px); refresh(); }
}

/* Rows. */
function drawRows() {
  lines = rowsOf(tracks, sel.el, closed).map((r) => (r.kind === "head" ? h("div", { class: "thead" }, "Also in this sequence") : r.kind === "layer" ? layerRow(r) : trackRow(r)));
  rowsEl.replaceChildren(...lines);
}
const rails = (r) => r.rails.map((on, k) => { const last = k === r.rails.length - 1; return (on || last) && h("i", { class: `rail-line${last ? " turn" : ""}${on ? "" : " stop"}`, style: { left: `${17 + k * 14}px` } }); });
const indent = (r) => ({ paddingLeft: `${10 + r.depth * 14}px` });
const snap = (v) => Math.round(v / SNAP) * SNAP;
/** Drag something on a lane. Without a real move it was a click. */
function grab(e, onMove, onClick) {
  let moved = false;
  const k = px;
  drag(e, (dx) => { if (!moved && Math.abs(dx) < 3) return; moved = busy = true; onMove(dx / k); }, () => { busy = false; if (moved) requestAnimationFrame(renderTimeline); else onClick?.(); });
}
const DIAMOND = "M0-4.5 4.5 0 0 4.5-4.5 0z";
const moveTo = (n, x, y) => n.setAttribute("transform", `translate(${x.toFixed(1)} ${y})`);

/** A layer: a thin line over everything inside it, with a hollow diamond wherever something starts or ends. */
function layerRow(r) {
  const me = nameOf(r.el), ids = r.all.map((t) => t.id), mine = () => tracks.filter((t) => ids.includes(t.id)), copies = same(r.el.dataset.tw).length;
  const fold = () => { play(r.shut ? "open" : "close"); r.shut ? closed.delete(r.el) : closed.add(r.el); drawRows(); refresh(); };
  const name = h("button", { type: "button", class: `tname${me.comp ? " comp" : ""}`, title: "Click to fold, double click to select this layer", "aria-expanded": String(!r.shut), style: indent(r), onclick: fold, ondblclick: () => r.el !== sel.el && r.el.isConnected && selectEl(r.el), onpointerenter: () => overlay.hover(r.el), onpointerleave: () => overlay.hover(null) },
    rails(r), h("span", { class: "kind" }, iconOf(r.el, me.comp)), h("b", {}, me.name), h("em", {}, copies > 1 ? `x${copies} ${words(r.el)}` : words(r.el)), h("span", { class: `tfold${r.shut ? " shut" : ""}` }, icon("M5 6.5 8 9.5 11 6.5")));
  const bar = h("path", { class: "span" }), hit = h("path", { class: "hit", onpointerdown: (e) => {
    const from0 = mine().map((t) => ({ id: t.id, start: t.start })), least = Math.min(...from0.map((x) => x.start));
    grab(e, (ms) => { const by = Math.max(-least, snap(ms)); from0.forEach((x) => { const t = tracks.find((n) => n.id === x.id); if (t && Math.round(t.start) !== Math.round(x.start + by)) engineOf(t).set(t, "start", x.start + by); }); });
  } });
  const svg = h("svg", { class: "ln" }, bar, hit), row = h("div", { class: `trow layerrow${r.depth ? "" : " first"}` }, name, h("div", { class: "lane" }, svg));
  let keys = [];
  row.update = () => {
    const list = mine();
    if (!list.length) return;
    const times = [...new Set(list.flatMap((t) => [Math.round(t.start), Math.round(t.start + t.duration + (t.tail || 0))]))].sort((a, b) => a - b), y = 13;
    const a = xOf(times[0]), b = xOf(times.at(-1));
    bar.setAttribute("d", `M${a} ${y}H${b}M${a} ${y - 5}v10M${b} ${y - 5}v10`); hit.setAttribute("d", `M${a} ${y}H${b}`);
    if (keys.length !== times.length) { keys.forEach((n) => n.remove()); keys = times.map(() => h("path", { class: "key hollow", d: DIAMOND })); svg.append(...keys); }
    keys.forEach((n, i) => moveTo(n, xOf(times[i]), y));
  };
  return row;
}
const words = (el) => (el.childElementCount === 0 ? el.textContent.trim().slice(0, 26) : "");

/** An animation: its easing drawn from start to end. Open, the row is tall enough to shape it. */
function trackRow(r) {
  const t0 = r.track, get = () => tracks.find((t) => t.id === t0.id) || t0, set = (f, v) => engineOf(t0).set(get(), f, v);
  const name = h("button", { type: "button", class: "tname", title: `${t0.engine === "gsap" ? "GSAP" : "CSS"}: ${t0.props}`, style: indent(r), onclick: () => toggleTrack(t0.id), onpointerenter: () => overlay.hover(t0.el), onpointerleave: () => overlay.hover(null) },
    h("i", { class: "dia" }), h("b", {}, t0.name.replace(/ transition$/, "")), h("em", {}, t0.props));
  const side = h("div", { class: "tside" }, rails(r), name), curve = easing(get, set, () => row.id === openId, () => toggleTrack(t0.id)), tag = h("span", { class: "tag" });
  const row = h("div", { class: `trow ${t0.engine}` }, side, h("div", { class: "lane" }, curve, tag));
  row.id = t0.id;
  let fields = null;
  row.update = () => {
    const t = get(), open = t.id === openId;
    row.classList.toggle("open", open); row.setAttribute("aria-current", String(t.id === activeId)); name.setAttribute("aria-expanded", String(open));
    if (open && !fields) side.append(fields = controls(get, set)); else if (!open && fields) { fields.remove(); fields = null; }
    curve.draw();
    tag.textContent = `${Math.round(t.duration)}ms${t.start ? ` after ${Math.round(t.start)}ms` : ""}${t.loop ? ", repeats" : ""}${t.tail ? ", staggered" : ""}${t.type === "scroll" ? ", on scroll" : ""}`;
    const x = xOf(t.start + t.duration + (t.tail || 0)) + 12, wide = tag.textContent.length * 6.4;
    tag.hidden = x - 12 > laneWidth() || x < PAD; // out of view
    // At the right edge the label moves under the line.
    tag.style.transform = x + wide > laneWidth() ? `translate(${laneWidth() - wide - 8}px,${curve.endY + 5}px)` : `translate(${Math.max(PAD, x)}px,${curve.endY - 8}px)`;
  };
  return row;
}
/** Only one animation is open at a time. */
function toggleTrack(id, on = openId !== id) {
  host.getRootNode().activeElement?.blur?.();
  activeId = id; openId = on ? id : null;
  play(on ? "open" : "close");
  look(1, 0); wantFit = on; refresh();
  if (on) lines.find((r) => r.id === id)?.scrollIntoView({ block: "nearest" });
  if (session) livePeek(active(), tracks);
}

/** Open the track a saved change belongs to and return the control for it. */
export function motionControl(e) {
  const type = e.prop.startsWith("animation") ? "animation" : "transition";
  const t = tracks.find((x) => (e.engine === "gsap" ? x.id === e.group : x.engine === "css" && x.tw === e.tw && x.type === type && x.name === e.track)) || tracks.find((x) => x.tw === e.tw);
  if (!t || !rowsEl) return null;
  closed.clear(); drawRows(); toggleTrack(t.id, true);
  const row = lines.find((r) => r.id === t.id);
  return row && controlFor(row, /duration$/.test(e.prop) ? "duration" : /delay$|^start$/.test(e.prop) ? "start" : "ease");
}

function refresh() {
  if (!head) return drawHead();
  sizeUp(); drawMini();
  const w = laneWidth();
  if (!busy) { // the scale stays still while something is dragged
    px = fitPx() * zoom;
    const t = wantFit && w > 1 && tracks.find((x) => x.id === openId);
    if (t) { wantFit = false; closer(t); px = fitPx() * zoom; }
  }
  fitBtn.hidden = zoom <= 1.001;
  const step = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((s) => s * px >= 64) || 10000, first = Math.ceil(from / step);
  const at = Array.from({ length: Math.max(0, Math.floor(msAt(w) / step) - first + 1) }, (_, i) => (first + i) * step);
  ruler.replaceChildren(...at.map((ms) => h("span", { style: { left: `${xOf(ms)}px` } }, `${round(ms / 1000, 2)}s`)));
  grid.replaceChildren(...at.map((ms) => h("i", { style: { left: `${xOf(ms)}px` } })));
  lines.forEach((r) => r.update?.());
  syncAll(rowsEl); drawHead();
}

/** The whole motion in one thin line. */
function drawMini() {
  const all = total(), step = [100, 200, 500, 1000, 2000, 5000].find((s) => all / s <= 8) || 10000, at = (ms) => `${(ms / all) * 100}%`;
  mini.replaceChildren(
    ...Array.from({ length: Math.ceil(all / step) }, (_, i) => h("span", { style: { left: at(i * step) } }, `${round((i * step) / 1000, 2)}s`)),
    ...tracks.map((t) => h("i", { class: t.engine, style: { left: at(t.start), width: at(t.duration) } })), h("u"));
}

/** Numbers and named curves, next to the open curve. */
function controls(get, set) {
  const p = () => parse(get().ease), engine = get().engine;
  const fams = ["Linear", ...Object.entries(FAMILIES).filter(([, f]) => !f.only || f.only === engine).map(([k]) => k), "Custom"];
  const dir = segmented({ label: "Easing direction", get: () => p().dir, set: (d) => { const f = p().family; set("ease", build(engine, FAMILIES[f] ? f : "Cubic", d)); }, options: [{ value: "in", label: "In" }, { value: "out", label: "Out" }, { value: "inOut", label: "In out" }] });
  const fam = select({ label: "Easing curve", get: () => p().family, set: (f) => { if (f === "Custom") set("ease", toCss(p().points || FAMILIES.Cubic.out)); else set("ease", build(engine, f, p().dir || "out")); }, options: fams.map((f) => ({ value: f, label: f })) });
  return h("div", { class: "tfields" },
    h("div", { class: "row" }, edits(numberField({ label: "Start", get: () => get().start, set: (v) => set("start", v), step: 10, min: 0, range: [0, 2000], digits: 0, unit: "ms" }), "start"), edits(numberField({ label: "Length", title: "Duration", get: () => get().duration, set: (v) => set("duration", v), step: 10, min: 10, range: [0, 2000], digits: 0, unit: "ms" }), "duration")),
    edits(fam, "ease"), dir);
}

/** The curve of one animation on its lane. It is drawn flatter when it swings far out. A handle that is further away than there is room stays inside, on its own line. */
function easing(get, set, isOpen, onClick) {
  const IN = 11, FAR = [-3, 4];
  let unit = 1, base = 0, H = ROW;
  const X = (x) => { const t = get(); return xOf(t.start + x * t.duration); }, Y = (y) => base - y * unit;
  const svg = h("svg", { class: "ln", role: "img", "aria-label": "Easing curve. Open it to drag the handles" });
  const line = (cls) => h("line", { class: cls }), put = (l, x1, y1, x2, y2) => Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => l.setAttribute(k, v));
  const floor = line("ax"), roof = line("ax"), tail = line("tail"), l1 = line("arm"), l2 = line("arm"), path = h("path", { class: "c" });
  const hit = h("path", { class: "hit", onpointerdown: (e) => { const s = get().start; activeId = get().id; grab(e, (ms) => set("start", Math.max(0, snap(s + ms))), onClick); } });
  const start = h("path", { class: "key", d: DIAMOND, onpointerdown: (e) => { const { start: s, duration: d } = get(); activeId = get().id; grab(e, (ms) => { const n = Math.max(0, Math.min(s + d - SNAP, snap(s + ms))); set("start", n); set("duration", s + d - n); }, onClick); } });
  const end = h("path", { class: "key", d: DIAMOND, onpointerdown: (e) => { const d = get().duration; activeId = get().id; grab(e, (ms) => set("duration", Math.max(SNAP, snap(d + ms))), onClick); } });
  /** Where the handle of a point is drawn, seen from the end of the curve it belongs to, and how much closer that is. */
  const place = (p, i) => {
    const ax = X(i ? 1 : 0), ay = Y(i ? 1 : 0), dx = X(p[i]) - ax, dy = Y(p[i + 1]) - ay, d = Math.hypot(dx, dy), W = laneWidth();
    if (!d) return { x: ax, y: ay, far: 1 };
    const room = Math.max(1, Math.min(dx ? ((dx > 0 ? Math.max(W - IN, ax) : Math.min(IN, ax)) - ax) / dx : Infinity, dy ? ((dy > 0 ? H - IN : IN) - ay) / dy : Infinity) * d), free = room * 0.7;
    const r = d <= free ? d : free + (room - free) * (1 - Math.exp((free - d) / (room - free)));
    return { x: ax + (dx * r) / d, y: ay + (dy * r) / d, far: d / r };
  };
  const dot = (i) => h("circle", { r: 5.5, onpointerdown: (e) => {
    const p0 = [...parse(get().ease).points], far = place(p0, i).far, u = unit, w = get().duration * px;
    busy = true;
    drag(e, (dx, dy) => { const p = [...parse(get().ease).points]; p[i] = Math.min(1, Math.max(0, p0[i] + (dx * far) / w)); p[i + 1] = Math.min(FAR[1], Math.max(FAR[0], p0[i + 1] - (dy * far) / u)); set("ease", toCss(p)); }, () => { busy = false; requestAnimationFrame(renderTimeline); }); } });
  const d1 = dot(0), d2 = dot(2);
  svg.append(floor, roof, tail, l1, l2, path, hit, start, end, d1, d2);
  svg.draw = () => {
    const t = get(), v = t.ease, open = isOpen(), { points: p } = parse(v), g = frame.win.__facetGsap?.gsap;
    const fn = p && !(t.engine === "gsap" && !String(v).startsWith("cubic")) ? bezier(p) : g && t.engine === "gsap" && v !== "custom" ? g.parseEase(v) : p ? bezier(p) : (x) => x;
    const N = open ? 120 : 40, ys = Array.from({ length: N + 1 }, (_, i) => fn(i / N)), lo = Math.min(0, ...ys), hi = Math.max(1, ...ys);
    H = open ? OPEN : ROW - 1;
    const edge = open ? IN : 6, most = open ? 74 : 12;
    unit = Math.min(most, (H - 2 * edge) / (hi - lo));
    base = Math.min(H - edge + lo * unit, Math.max(edge + hi * unit, (H + unit) / 2));
    const d = ys.map((y, i) => `${i ? "L" : "M"}${X(i / N).toFixed(1)} ${Y(y).toFixed(1)}`).join("");
    path.setAttribute("d", d); hit.setAttribute("d", d);
    moveTo(start, X(0), Y(0)); moveTo(end, X(1), Y(1)); svg.endY = Y(1);
    put(tail, X(1), Y(1), xOf(t.start + t.duration + (t.tail || 0)), Y(1));
    put(floor, 0, Y(0), laneWidth(), Y(0)); put(roof, 0, Y(1), laneWidth(), Y(1));
    [floor, roof].forEach((n) => { n.style.display = open ? "" : "none"; });
    [d1, d2, l1, l2].forEach((n) => { n.style.display = open && p ? "" : "none"; });
    if (open && p) [[d1, l1, 0], [d2, l2, 2]].forEach(([c, l, i]) => { const at = place(p, i); c.setAttribute("cx", at.x); c.setAttribute("cy", at.y); put(l, X(i ? 1 : 0), Y(i ? 1 : 0), at.x, at.y); });
  };
  return svg;
}
