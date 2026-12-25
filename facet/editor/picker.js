// The colour picker: an area for the shade, a strip for the hue, opacity, and the site's own colours.
import { drag, h, icon, numberField } from "./ui.js";
import * as state from "./state.js";
import { onSelect } from "./target.js";
import { play } from "./sound.js";
import { toHex, tokens, withAlpha, typed } from "./color.js";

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

export function openTint(anchor, { title, get, set }) {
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
  const alpha = numberField({ label: icon("M2 2h4v4H2zM6 6h4v4H6zM2 10h4v4H2zM10 2h4v4h-4zM10 10h4v4h-4z"), title: "Opacity of the colour", unit: "%", min: 0, max: 100, digits: 0, get: () => a * 100, set: (v) => { a = v / 100; send(); } });
  const dropper = window.EyeDropper && h("button", { type: "button", class: "square", title: "Pick a colour from the screen", "aria-label": "Pick a colour from the screen", onclick: async () => { try { const r = await new window.EyeDropper().open(); set(toHex(r.sRGBHex).hex); draw(); } catch {} } }, icon("M9 4l3 3M10.5 5.5l-6 6-2 .5.5-2 6-6M10 3l1.5-1a1.4 1.4 0 0 1 2 2L12.500 5.500"));
  const own = tokens();
  const pop = h("div", { class: "pop tintpop", role: "dialog", "aria-label": title, onkeydown: (e) => { if (e.key === "Escape") { e.stopPropagation(); closeTint(); anchor.focus(); } } },
    h("div", { class: "tinthead" }, h("div", { class: "field plain" }, swatch, h("b", { class: "hash" }, "#"), text), alpha, dropper), area, strip,
    own.length > 0 && h("div", { class: "part" }, h("span", {}, "Site colours")),
    own.length > 0 && h("div", { class: "chips" }, own.map((x) => { const name = x.name.replace("--color-", ""); return h("button", { type: "button", title: name, "aria-label": name, style: { background: toHex(x.value).hex }, onclick: () => { set(`var(${x.name})`); draw(); } }); })));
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
  }
  const stop = state.subscribe(draw), outside = (e) => { if (!pop.contains(e.target) && e.target !== anchor) closeTint(); };
  shut = () => { shut = null; stop(); pop.remove(); root.removeEventListener("pointerdown", outside, true); };
  shut.anchor = anchor;
  root.querySelector(".pop")?.remove();
  root.querySelector(".shell").append(pop);
  draw();
  const r = root.querySelector(".right").getBoundingClientRect(), y = anchor.getBoundingClientRect().top;
  Object.assign(pop.style, { right: `${innerWidth - r.left + 8}px`, top: `${Math.max(8, Math.min(y - 8, innerHeight - pop.offsetHeight - 48))}px` });
  root.addEventListener("pointerdown", outside, true);
}
