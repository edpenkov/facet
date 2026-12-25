// One timeline for every engine. It only knows start, duration and ease.
import { nameOf } from "./names.js";
import { edits, controlFor, h, drag, numberField, segmented, select, round, icon, syncAll } from "./ui.js";
import { frame } from "./frame.js";
import { sel } from "./target.js";
import { engines, engineOf } from "./engines/index.js";
import { FAMILIES, parse, build, toCss, bezier } from "./engines/ease.js";

const SNAP = 10;
let host, tracks = [], activeId = null, session = null, time = 0, raf = 0, playing = false, looping = false, sig = "", stale = false, px = 1;
let ruler, head, rowsEl, playBtn, easeBox, clock;

export const tracksFor = (el) => {
  if (!el?.isConnected) return [];
  const els = [el, ...el.querySelectorAll("[data-tw]")], seen = new Set();
  return engines.flatMap((e) => e.tracks(els)).filter((t) => !seen.has(t.id) && seen.add(t.id)).slice(0, 40);
};
const total = () => Math.max(300, ...tracks.map((t) => t.start + t.duration + (t.tail || 0)));
const active = () => tracks.find((t) => t.id === activeId) || tracks[0];

export function mountTimeline(el) { host = el; }

function open() {
  if (session && !stale) return;
  stop(); stale = false;
  const parts = engines.map((e) => e.prepare(tracks.filter((t) => t.engine === e.id)));
  session = { seek: (t) => parts.forEach((p) => p.seek(t)), release: () => parts.forEach((p) => p.release()) };
}
export function stop() {
  cancelAnimationFrame(raf); playing = false;
  session?.release(); session = null;
  if (playBtn) playBtn.replaceChildren(icon("M5 3.5v9l7-4.5z"));
}
function seek(t) { open(); time = Math.max(0, Math.min(total(), t)); session.seek(time); drawHead(); }
export function toggle() {
  if (!tracks.length) return;
  if (playing) { cancelAnimationFrame(raf); playing = false; playBtn.replaceChildren(icon("M5 3.5v9l7-4.5z")); return; }
  const from = time >= total() - 1 ? 0 : time;
  open(); playing = true;
  playBtn.replaceChildren(icon("M5.5 3.5v9M10.5 3.5v9"));
  let t0 = performance.now() - from;
  const step = (now) => {
    if (!playing) return;
    let t = now - t0;
    if (stale) { stop(); time = 0; return toggle(); }
    if (t >= total()) {
      if (looping) { t0 = now + 350; t = total(); } else { time = total(); session.seek(time); drawHead(); setTimeout(() => { if (!playing) stop(); }, 500); playing = false; playBtn.replaceChildren(icon("M5 3.5v9l7-4.5z")); return; }
    }
    if (t >= 0) { time = t; session.seek(t); drawHead(); }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

function drawHead() {
  if (!head) return;
  head.style.transform = `translateX(${time * px}px)`;
  clock.textContent = `${(time / 1000).toFixed(2)}s`;
}

export function renderTimeline() {
  if (!host || host.hidden) return;
  if (!sel.el) { stop(); tracks = []; sig = ""; head = null; host.replaceChildren(h("p", { class: "empty" }, "Select something on the page to see its motion.")); return; }
  for (const e of engines) e.sync();
  tracks = tracksFor(sel.el);
  const next = `${sel.tw}|${frame.mode}|${tracks.map((t) => t.id).join()}`;
  if (next !== sig) { stop(); time = 0; sig = next; layout(); } else if (session) stale = true;
  refresh();
}

function layout() {
  head = null;
  if (!tracks.length) {
    host.replaceChildren(h("p", { class: "empty" }, "No motion on this element yet. Add a request in the Layout panel, for example: lift the card on hover."));
    return;
  }
  if (!tracks.some((t) => t.id === activeId)) activeId = tracks[0].id;
  playBtn = h("button", { type: "button", class: "play", "aria-label": "Play or pause", onclick: toggle }, icon("M5 3.5v9l7-4.5z"));
  const loop = h("button", { type: "button", class: "ghost", "aria-pressed": String(looping), onclick: () => { looping = !looping; loop.setAttribute("aria-pressed", String(looping)); } }, "Loop");
  clock = h("output", {}, "0.00s");
  ruler = h("div", { class: "ruler", onpointerdown: (e) => {
    const left = ruler.getBoundingClientRect().left, go = (x) => { if (playing) toggle(); seek((x - left) / px); };
    go(e.clientX); drag(e, (_, __, m) => go(m.clientX)); } });
  head = h("div", { class: "head" });
  rowsEl = h("div", { class: "rows" });
  easeBox = h("div", { class: "ease" });
  const lanes = h("div", { class: "lanes" }, ruler, rowsEl, h("div", { class: "headwrap" }, head));
  host.replaceChildren(h("div", { class: "tl" }, h("div", { class: "tlbar" }, playBtn, loop, clock), lanes), easeBox);
  rowsEl.replaceChildren(...tracks.map(makeRow));
  easePanel();
}

function makeRow(t0) {
  const get = () => tracks.find((t) => t.id === t0.id) || t0;
  const name = h("button", { type: "button", class: "tname", onclick: () => pick(t0.id) }, h("b", {}, label(t0)), h("span", {}, `${t0.engine === "gsap" ? "GSAP" : "CSS"} ${t0.name.toLowerCase()}: ${t0.props}`));
  const change = (field, v) => engineOf(t0).set(get(), field, v);
  const snap = (v) => Math.max(0, Math.round(v / SNAP) * SNAP);
  const edge = h("i", { title: "Drag to change duration", onpointerdown: (e) => { pick(t0.id); const d = get().duration, k = px; drag(e, (dx) => change("duration", Math.max(SNAP, snap(d + dx / k))), () => requestAnimationFrame(refresh)); } });
  const text = h("span");
  const bar = h("div", { class: `bar ${t0.engine}`, onpointerdown: (e) => { pick(t0.id); const s = get().start, k = px; drag(e, (dx) => change("start", snap(s + dx / k)), () => requestAnimationFrame(refresh)); } }, text, edge);
  const r = h("div", { class: "trow" }, name, h("div", { class: "lane" }, bar));
  r.track = t0.id;
  r.update = () => {
    const t = get();
    Object.assign(bar.style, { left: `${t.start * px}px`, width: `${Math.max(8, t.duration * px)}px` });
    text.textContent = `${Math.round(t.duration)}ms${t.loop ? ", repeats" : ""}${t.tail ? ", staggered" : ""}${t.type === "scroll" ? ", scroll" : ""}`;
    r.setAttribute("aria-current", String(t.id === activeId));
  };
  return r;
}
const label = (t) => (t.el.childElementCount === 0 && t.el.textContent.trim().slice(0, 26)) || nameOf(t.el).name;
function pick(id) { if (activeId !== id) { host.getRootNode().activeElement?.blur?.(); activeId = id; easePanel(); refresh(); } }

/** Open the track a saved change belongs to and return the control for it. */
export function motionControl(e) {
  const type = e.prop.startsWith("animation") ? "animation" : "transition";
  const t = tracks.find((x) => (e.engine === "gsap" ? x.id === e.group : x.engine === "css" && x.tw === e.tw && x.type === type && x.name === e.track)) || tracks.find((x) => x.tw === e.tw);
  if (!t || !easeBox) return null;
  pick(t.id);
  return controlFor(easeBox, /duration$/.test(e.prop) ? "duration" : /delay$|^start$/.test(e.prop) ? "start" : "ease");
}

function refresh() {
  if (!head) return;
  const lane = rowsEl.querySelector(".lane"), w = lane?.clientWidth || 400;
  const dragging = host.querySelector(".bar:active"); // keep the scale still while a bar moves
  if (!dragging) px = (w - 24) / (total() * 1.1);
  const stepMs = [50, 100, 200, 500, 1000, 2000, 5000].find((s) => s * px >= 56) || 10000;
  ruler.replaceChildren(...Array.from({ length: Math.floor(w / px / stepMs) + 1 }, (_, i) => h("span", { style: { left: `${i * stepMs * px}px` } }, `${round((i * stepMs) / 1000, 2)}s`)));
  rowsEl.childNodes.forEach((r) => r.update());
  syncAll(easeBox); drawHead();
}

function easePanel() {
  const t = active();
  if (!t) return;
  const now = () => active() || t, set = (f, v) => engineOf(now()).set(now(), f, v), p = () => parse(now().ease);
  const fams = ["Linear", ...Object.entries(FAMILIES).filter(([, f]) => !f.only || f.only === t.engine).map(([k]) => k), "Custom"];
  const dir = segmented({ label: "Easing direction", get: () => p().dir, set: (d) => { const f = p().family; set("ease", build(t.engine, FAMILIES[f] ? f : "Cubic", d)); }, options: [{ value: "in", label: "In" }, { value: "out", label: "Out" }, { value: "inOut", label: "In out" }] });
  const fam = select({ label: "Easing curve", get: () => p().family, set: (f) => { if (f === "Custom") set("ease", toCss(p().points || FAMILIES.Cubic.out)); else set("ease", build(t.engine, f, p().dir || "out")); }, options: fams.map((f) => ({ value: f, label: f })) });
  easeBox.replaceChildren(
    h("div", { class: "row" }, edits(numberField({ label: "Start", get: () => now().start, set: (v) => set("start", v), step: 10, min: 0, digits: 0, unit: "ms" }), "start"), edits(numberField({ label: "Length", title: "Duration", get: () => now().duration, set: (v) => set("duration", v), step: 10, min: 10, digits: 0, unit: "ms" }), "duration")),
    h("div", { class: "row" }, dir, edits(fam, "ease")), curve(now, set));
}

function curve(now, set) {
  const W = 220, H = 136, m = 40, X = (x) => 10 + x * (W - 20), Y = (y) => H - m - y * (H - 2 * m);
  const path = h("path", { class: "c" }), l1 = h("line"), l2 = h("line");
  const svg = h("svg", { viewBox: `0 0 ${W} ${H}`, class: "curve", role: "img", "aria-label": "Easing curve. Drag the handles to shape it" });
  const dot = (i) => h("circle", { r: 6, tabindex: 0, onpointerdown: (e) => {
    const box = svg.getBoundingClientRect(), p0 = [...parse(now().ease).points], k = W / box.width;
    drag(e, (dx, dy) => { const p = [...parse(now().ease).points]; p[i] = Math.min(1, Math.max(0, p0[i] + (dx * k) / (W - 20))); p[i + 1] = Math.min(1.9, Math.max(-0.9, p0[i + 1] - (dy * k) / (H - 2 * m))); set("ease", toCss(p)); }); } });
  const d1 = dot(0), d2 = dot(2);
  svg.append(h("line", { x1: X(0), y1: Y(0), x2: X(1), y2: Y(0), class: "ax" }), h("line", { x1: X(0), y1: Y(1), x2: X(1), y2: Y(1), class: "ax" }), l1, l2, path, d1, d2);
  svg.sync = () => {
    const v = now().ease, { points: p } = parse(v), g = frame.win.__tweakGsap?.gsap;
    const fn = p && !(now().engine === "gsap" && !String(v).startsWith("cubic")) ? bezier(p) : g && now().engine === "gsap" && v !== "custom" ? g.parseEase(v) : p ? bezier(p) : null;
    path.setAttribute("d", fn ? Array.from({ length: 61 }, (_, i) => `${i ? "L" : "M"}${X(i / 60).toFixed(1)} ${Y(fn(i / 60)).toFixed(1)}`).join("") : "");
    [d1, d2, l1, l2].forEach((n) => { n.style.display = p ? "" : "none"; });
    if (!p) return;
    const at = (n, x, y) => { n.setAttribute("cx", X(x)); n.setAttribute("cy", Y(y)); };
    at(d1, p[0], p[1]); at(d2, p[2], p[3]);
    [[l1, 0, 0, p[0], p[1]], [l2, 1, 1, p[2], p[3]]].forEach(([l, a, b, c, d]) => { l.setAttribute("x1", X(a)); l.setAttribute("y1", Y(b)); l.setAttribute("x2", X(c)); l.setAttribute("y2", Y(d)); });
  };
  svg.sync();
  return svg;
}
