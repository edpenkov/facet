// The colour picker: the site's own colours as a list on top, then an area for the shade, a strip for the hue and opacity.
import { drag, h, icon, numberField } from "./ui.js";
import * as state from "./state.js";
import { onSelect } from "./target.js";
import { play } from "./sound.js";
import { toHex, withAlpha, typed } from "./color.js";
import { colours, labelOf, mix, tree } from "./swatches.js";

let shut = null;
export const closeTint = () => shut?.();
onSelect(closeTint);

const clamp = (n) => Math.min(1, Math.max(0, n));
function toHsv(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  const t = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { t: t / 6, s: v ? d / v : 0, v };
}
function fromHsv({ t, s, v }) {
  const f = (n) => { const k = (n + t * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, "0"); };
  return `#${f(5)}${f(3)}${f(1)}`;
}

const folds = new Map(); // what was folded or unfolded by hand
const ARROW = "M5 6.5 8 9.5 11 6.5";
/** Colours of the site as layers: a click takes one, an arrow folds what is under it. */
function styleList(el, pick, now) {
  const all = colours(el), values = new Map(all.map((x) => [x.name, x.value])), rows = [];
  if (!all.length) return null;
  const nodes = tree(all.map((x) => x.name));
  const has = (n, name) => n.name === name || n.kids.some((k) => has(k, name));
  const make = (n, depth, i) => {
    const group = !n.name, parent = n.kids.length > 0, key = n.path;
    const shut = parent && (folds.get(key) ?? (group && depth === 0 && i > 0)) && !has(n, now);
    const value = n.name && toHex(values.get(n.name));
    const swatch = n.name && h("i", { class: "swatch", style: { "--c": "" } });
    if (swatch) swatch.style.setProperty("--c", withAlpha(value.hex, value.alpha));
    const fold = () => { const on = !box.classList.contains("shut"); box.classList.toggle("shut", on); folds.set(key, on); arrow.setAttribute("aria-expanded", String(!on)); play(on ? "close" : "open"); };
    const arrow = parent && h("button", { type: "button", class: "twist", "aria-expanded": String(!shut), "aria-label": `${shut ? "Show" : "Hide"} what is under ${n.label}`, onclick: (e) => { e.stopPropagation(); fold(); } }, icon(ARROW));
    const row = h("button", { type: "button", class: `srow${group ? " head" : ""}`, title: n.name ? `${n.name}, ${value.hex}` : n.label, style: { paddingLeft: `${6 + depth * 12}px` }, onclick: () => (group ? fold() : pick(n.name)) }, swatch, h("span", {}, n.label), n.name && h("em", {}, value.hex.slice(1)));
    if (n.name) { row.swatchName = n.name; rows.push(row); }
    const box = h("div", { class: `snode${shut ? " shut" : ""}` }, h("div", { class: `sline${parent ? " has" : ""}` }, row, arrow), parent && h("div", { class: "foldbox" }, h("div", {}, n.kids.map((k, j) => make(k, depth + 1, j)))));
    return box;
  };
  const list = h("div", { class: "styles", role: "group", "aria-label": "Colours of the site" }, nodes.map((n, i) => make(n, 0, i)));
  list.mark = (name) => rows.forEach((r) => r.setAttribute("aria-pressed", String(r.swatchName === name)));
  return list;
}

export function openTint(anchor, { title, get, set, of, link }) {
  const again = shut?.anchor === anchor;
  closeTint();
  if (again) return;
  const root = anchor.getRootNode();
  let c = { t: 0, s: 0, v: 0 }, a = 1, mine = "";
  const send = () => { mine = fromHsv(c); set(withAlpha(mine, a)); draw(); };
  const dot = h("i"), knob = h("i");
  const slide = (move) => (e) => { const n = e.currentTarget, at = (m) => { const r = n.getBoundingClientRect(); move(clamp((m.clientX - r.left) / r.width), clamp((m.clientY - r.top) / r.height)); if (!a) a = 1; send(); }; drag(e, (dx, dy, m) => at(m)); at(e); n.focus({ preventScroll: true }); };
  const keys = (move) => (e) => { const s = e.shiftKey ? 0.1 : 0.01, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); play("tick"); move(...d); send(); };
  const area = h("div", { class: "shade", tabindex: "0", role: "slider", "aria-label": "Shade", onpointerdown: slide((x, y) => { c.s = x; c.v = 1 - y; }), onkeydown: keys((x, y) => { c.s = clamp(c.s + x); c.v = clamp(c.v - y); }) }, dot);
  const strip = h("div", { class: "hue", tabindex: "0", role: "slider", "aria-label": "Hue", "aria-valuemin": "0", "aria-valuemax": "360", onpointerdown: slide((x) => { c.t = Math.min(x, 0.9999); }), onkeydown: keys((x, y) => { c.t = Math.min(clamp(c.t + x + y), 0.9999); }) }, knob);
  const swatch = h("i", { class: "swatch" }), text = h("input", { class: "num", "aria-label": `${title} value`, spellcheck: "false" });
  text.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { const v = typed(text.value, a); if (v) set(v); text.blur(); draw(); } if (e.key === "Escape") { text.blur(); draw(); } });
  text.addEventListener("blur", () => { const v = typed(text.value, a); if (v && toHex(v).hex !== toHex(get()).hex) set(v); });
  const alpha = numberField({ label: icon("M2 2h4v4H2zM6 6h4v4H6zM2 10h4v4H2zM10 2h4v4h-4zM10 10h4v4h-4z"), title: "Opacity of the colour", unit: "%", min: 0, max: 100, digits: 0, get: () => a * 100, set: (v) => { a = v / 100; const name = link?.(); if (!name) return send(); set(mix(name, a)); draw(); } });
  const dropper = window.EyeDropper && h("button", { type: "button", class: "square", title: "Pick a colour from the screen", "aria-label": "Pick a colour from the screen", onclick: async () => { try { const r = await new window.EyeDropper().open(); set(toHex(r.sRGBHex).hex); draw(); } catch {} } }, icon("M9 4l3 3M10.5 5.5l-6 6-2 .5.5-2 6-6M10 3l1.5-1a1.4 1.4 0 0 1 2 2L12.500 5.500"));
  const el = of?.(), own = el?.isConnected ? styleList(el, (name) => { if (link() !== name) { set(mix(name, 1)); play("on"); } draw(); }, link()) : null;
  const linked = h("span", { class: "now" });
  const pop = h("div", { class: "pop tintpop", role: "dialog", "aria-label": title, onkeydown: (e) => { if (e.key === "Escape") { e.stopPropagation(); closeTint(); anchor.focus(); } } },
    own && h("div", { class: "stylehead" }, h("span", {}, "Site colours"), linked), own,
    h("div", { class: "tinthead" }, h("div", { class: "field plain" }, swatch, h("b", { class: "hash" }, "#"), text), alpha, dropper), area, strip);
  function draw() {
    if (!anchor.isConnected) return closeTint();
    const now = toHex(get());
    a = now.alpha;
    // A grey has no hue of its own, so the strip stays where the hand left it.
    if (now.hex !== mine) { const n = toHsv(now.hex); c = { t: n.s && n.v ? n.t : c.t, s: n.v ? n.s : c.s, v: n.v }; mine = now.hex; }
    area.style.setProperty("--hue", fromHsv({ t: c.t, s: 1, v: 1 }));
    Object.assign(dot.style, { left: `${c.s * 100}%`, top: `${(1 - c.v) * 100}%`, background: now.hex });
    knob.style.left = `${c.t * 100}%`;
    area.setAttribute("aria-valuetext", now.hex); strip.setAttribute("aria-valuenow", String(Math.round(c.t * 360)));
    swatch.style.setProperty("--c", withAlpha(now.hex, a));
    if (root.activeElement !== text) text.value = now.hex.slice(1);
    alpha.sync();
    if (own) { const name = link(); own.mark(name); linked.textContent = name ? labelOf(name) : "Not linked"; }
  }
  const stop = state.subscribe(draw), outside = (e) => { if (!pop.contains(e.target) && !anchor.parentElement?.contains(e.target)) closeTint(); };
  shut = () => { shut = null; stop(); pop.remove(); root.removeEventListener("pointerdown", outside, true); };
  shut.anchor = anchor;
  root.querySelector(".pop")?.remove();
  root.querySelector(".shell").append(pop);
  draw();
  const r = root.querySelector(".right").getBoundingClientRect(), y = anchor.getBoundingClientRect().top;
  Object.assign(pop.style, { right: `${innerWidth - r.left + 8}px`, top: `${Math.max(8, Math.min(y - 8, innerHeight - pop.offsetHeight - 48))}px` });
  root.addEventListener("pointerdown", outside, true);
  own?.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
}
