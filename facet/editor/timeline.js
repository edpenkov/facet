// One timeline for every engine. It only knows start, duration and ease.
// A thin bar is always at the bottom: play and drag through the motion there. It unfolds into tracks and easing.
import { nameOf } from "./names.js";
import { edits, controlFor, h, drag, numberField, segmented, select, round, icon, syncAll } from "./ui.js";
import { frame } from "./frame.js";
import { sel } from "./target.js";
import { engines, engineOf } from "./engines/index.js";
import { play } from "./sound.js";
import { livePeek, hidePeek } from "./peek.js";
import { FAMILIES, parse, build, toCss, bezier } from "./engines/ease.js";

const SNAP = 10, HOLD = 1400; // how long the end of a motion stays in view
let host, tracks = [], activeId = null, session = null, time = 0, raf = 0, playing = false, looping = false, sig = "", stale = false, px = 1;
let ruler, head, rowsEl, playBtn, easeBox, clock, body, mini, foldBtn, loopBtn, unfolded = false;
const PLAY = "M5.5 4v8l6-4z", PAUSE = "M5 4h2v8H5zM9 4h2v8H9z", KEY = "facet:timeline";

export const tracksFor = (el) => {
  if (!el?.isConnected) return [];
  const els = [el, ...el.querySelectorAll("[data-tw]")], seen = new Set();
  return engines.flatMap((e) => e.tracks(els)).filter((t) => !seen.has(t.id) && seen.add(t.id)).slice(0, 40);
};
const total = () => Math.max(300, ...tracks.map((t) => t.start + t.duration + (t.tail || 0)));
const active = () => tracks.find((t) => t.id === activeId) || tracks[0];

export function mountTimeline(el) {
  host = el; sig = null; head = null;
  playBtn = h("button", { type: "button", class: "play", title: "Play or pause, Space", "aria-label": "Play or pause", onclick: toggle }, icon(PLAY));
  loopBtn = h("button", { type: "button", class: "square", title: "Loop", "aria-label": "Loop", "aria-pressed": String(looping), onclick: () => { looping = !looping; loopBtn.setAttribute("aria-pressed", String(looping)); } }, icon("M4 9.5V7a2.5 2.5 0 0 1 2.5-2.5H13M11 2.5l2 2-2 2M12 6.5V9a2.5 2.5 0 0 1-2.5 2.5H3M5 13.5l-2-2 2-2"));
  clock = h("output", { title: "Now and total, in seconds" });
  mini = h("div", { class: "mini", onpointerdown: (e) => { if (!tracks.length) return; const box = mini.getBoundingClientRect(); scrub(e, (x) => ((x - box.left) / box.width) * total()); } });
  foldBtn = h("button", { type: "button", class: "square wideish", onclick: () => setUnfolded(!unfolded) }, "Timeline", icon("M5 9.5 8 6.5 11 9.5"));
  body = h("div", { class: "tlbody" });
  host.replaceChildren(h("div", { class: "tlbar" }, playBtn, loopBtn, clock, mini, foldBtn), body);
  setUnfolded(sessionStorage.getItem(KEY) === "1", true);
  renderTimeline();
}
export function setUnfolded(on, quiet = false) {
  if (!quiet && on !== unfolded) play(on ? "open" : "close");
  unfolded = on;
  sessionStorage.setItem(KEY, on ? "1" : "");
  host.classList.toggle("open", on); body.inert = !on;
  foldBtn.setAttribute("aria-expanded", String(on)); foldBtn.title = on ? "Fold the timeline" : "Unfold the timeline";
  if (on) requestAnimationFrame(refresh);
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
  if (head) head.style.transform = `translateX(${time * px}px)`;
}

export function renderTimeline() {
  if (!host?.isConnected) return;
  if (!sel.el) { if (sig === "") return; stop(); tracks = []; time = 0; sig = ""; blank("Select something to see its motion"); return; }
  for (const e of engines) e.sync();
  tracks = tracksFor(sel.el);
  const next = `${sel.tw}|${frame.mode}|${tracks.map((t) => t.id).join()}`;
  if (next !== sig) { stop(); time = 0; sig = next; layout(); } else if (session) stale = true;
  refresh();
}

function blank(text) {
  head = null;
  body.replaceChildren(h("p", { class: "empty" }, `${text}.`)); mini.replaceChildren(h("span", { class: "hint" }, text));
  playBtn.disabled = true; mini.classList.remove("live"); drawHead();
}
function layout() {
  head = null;
  if (!tracks.length) {
    blank("No motion here yet");
    body.replaceChildren(h("p", { class: "empty" }, "No motion on this element yet. Add a request in the Layout panel, for example: lift the card on hover."));
    return;
  }
  if (!tracks.some((t) => t.id === activeId)) activeId = tracks[0].id;
  playBtn.disabled = false; mini.classList.add("live");
  ruler = h("div", { class: "ruler", onpointerdown: (e) => { const left = ruler.getBoundingClientRect().left; scrub(e, (x) => (x - left) / px); } });
  head = h("div", { class: "head" });
  rowsEl = h("div", { class: "rows" });
  easeBox = h("div", { class: "ease" });
  const lanes = h("div", { class: "lanes" }, ruler, rowsEl, h("div", { class: "headwrap" }, head));
  body.replaceChildren(lanes, easeBox);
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
function pick(id) { if (activeId !== id) { host.getRootNode().activeElement?.blur?.(); activeId = id; easePanel(); refresh(); if (session) livePeek(active(), tracks); } }

/** Open the track a saved change belongs to and return the control for it. */
export function motionControl(e) {
  const type = e.prop.startsWith("animation") ? "animation" : "transition";
  const t = tracks.find((x) => (e.engine === "gsap" ? x.id === e.group : x.engine === "css" && x.tw === e.tw && x.type === type && x.name === e.track)) || tracks.find((x) => x.tw === e.tw);
  if (!t || !easeBox) return null;
  pick(t.id);
  return controlFor(easeBox, /duration$/.test(e.prop) ? "duration" : /delay$|^start$/.test(e.prop) ? "start" : "ease");
}

function refresh() {
  if (!head) return drawHead();
  drawMini();
  const lane = rowsEl.querySelector(".lane"), w = lane?.clientWidth || 400;
  const dragging = host.querySelector(".bar:active"); // keep the scale still while a bar moves
  if (!dragging) px = (w - 24) / (total() * 1.1);
  const stepMs = [50, 100, 200, 500, 1000, 2000, 5000].find((s) => s * px >= 56) || 10000;
  ruler.replaceChildren(...Array.from({ length: Math.floor(w / px / stepMs) + 1 }, (_, i) => h("span", { style: { left: `${i * stepMs * px}px` } }, `${round((i * stepMs) / 1000, 2)}s`)));
  rowsEl.childNodes.forEach((r) => r.update());
  syncAll(easeBox); drawHead();
}

/** The whole motion in one thin line. */
function drawMini() {
  const all = total(), step = [100, 200, 500, 1000, 2000, 5000].find((s) => all / s <= 8) || 10000, at = (ms) => `${(ms / all) * 100}%`;
  mini.replaceChildren(
    ...Array.from({ length: Math.ceil(all / step) }, (_, i) => h("span", { style: { left: at(i * step) } }, `${round((i * step) / 1000, 2)}s`)),
    ...tracks.map((t) => h("i", { class: t.engine, style: { left: at(t.start), width: at(t.duration) } })), h("u"));
}

function easePanel() {
  const t = active();
  if (!t) return;
  const now = () => active() || t, set = (f, v) => engineOf(now()).set(now(), f, v), p = () => parse(now().ease);
  const fams = ["Linear", ...Object.entries(FAMILIES).filter(([, f]) => !f.only || f.only === t.engine).map(([k]) => k), "Custom"];
  const dir = segmented({ label: "Easing direction", get: () => p().dir, set: (d) => { const f = p().family; set("ease", build(t.engine, FAMILIES[f] ? f : "Cubic", d)); }, options: [{ value: "in", label: "In" }, { value: "out", label: "Out" }, { value: "inOut", label: "In out" }] });
  const fam = select({ label: "Easing curve", get: () => p().family, set: (f) => { if (f === "Custom") set("ease", toCss(p().points || FAMILIES.Cubic.out)); else set("ease", build(t.engine, f, p().dir || "out")); }, options: fams.map((f) => ({ value: f, label: f })) });
  easeBox.replaceChildren(
    h("div", { class: "row" }, edits(numberField({ label: "Start", get: () => now().start, set: (v) => set("start", v), step: 10, min: 0, range: [0, 2000], digits: 0, unit: "ms" }), "start"), edits(numberField({ label: "Length", title: "Duration", get: () => now().duration, set: (v) => set("duration", v), step: 10, min: 10, range: [0, 2000], digits: 0, unit: "ms" }), "duration")),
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
    const v = now().ease, { points: p } = parse(v), g = frame.win.__facetGsap?.gsap;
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
