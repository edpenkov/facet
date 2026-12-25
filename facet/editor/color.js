import { h } from "./ui.js";
import { openTint } from "./picker.js";
import { labelOf, linkOf } from "./swatches.js";
const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
/** Any CSS colour, including oklch and lab, to { hex, alpha }. */
export function toHex(c) {
  const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(c); // the canvas is not exact for faint colours
  if (m) return { hex: "#" + m.slice(1, 4).map((n) => Math.round(n).toString(16).padStart(2, "0")).join(""), alpha: m[4] == null ? 1 : Number(m[4]) };
  const p = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)$/.exec(c);
  if (p) return { hex: "#" + p.slice(1, 4).map((n) => Math.round(Math.min(1, Math.max(0, n)) * 255).toString(16).padStart(2, "0")).join(""), alpha: p[4] == null ? 1 : Number(p[4]) };
  ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return { hex: "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join(""), alpha: a / 255 };
}
const byte = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
export const withAlpha = (hex, a) => (a >= 0.998 ? hex : hex + byte(a));
/** What a person typed, as a CSS colour, or null. A plain hex keeps the opacity there was. */
export function typed(v, alpha = 1) {
  v = v.trim();
  if (/^#?([\da-f]{3}|[\da-f]{6})$/i.test(v)) return withAlpha(toHex(`#${v.replace("#", "")}`).hex, alpha || 1);
  if (/^[\da-f]{8}$/i.test(v)) v = `#${v}`;
  return CSS.supports("color", v) ? v : null;
}
/** Swatch plus typed value, or the name when the colour comes from the site's own set. get returns any CSS colour, set gets what was picked or typed. */
export function colorField({ title, get, set, of, prop }) {
  const link = () => { const el = of?.(); return el?.isConnected ? linkOf(el, prop, get(), toHex) : null; };
  const open = () => openTint(swatch, { title, get, set, of, link });
  const swatch = h("button", { type: "button", class: "swatch", title: `${title}: open the picker`, "aria-label": `${title}: open the picker`, onclick: open });
  const hash = h("b", { class: "hash" }, "#"), text = h("input", { class: "num", "aria-label": `${title} value`, spellcheck: "false" }), name = h("button", { type: "button", class: "linked", onclick: open });
  text.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") text.blur(); });
  text.addEventListener("focus", () => text.select());
  let dirty = false;
  text.addEventListener("input", () => { dirty = true; });
  text.pending = () => dirty;
  text.redraw = () => { dirty = false; show(true); text.select(); };
  text.addEventListener("change", () => { if (!dirty) return; dirty = false; const v = typed(text.value, toHex(get()).alpha); if (v) set(v); else show(true); });
  const el = h("div", { class: "field plain" }, swatch, hash, text, name);
  const show = (force) => {
    const v = get(); if (!v) return;
    const c = toHex(v), busy = text.getRootNode().activeElement === text, own = busy ? null : link();
    swatch.style.setProperty("--c", withAlpha(c.hex, c.alpha)); swatch.classList.toggle("none", c.alpha === 0);
    name.hidden = !own; text.hidden = !!own; hash.hidden = !!own || c.alpha === 0;
    if (own) { name.textContent = labelOf(own); name.title = `${own}, ${c.hex}. Click to choose another one`; }
    if (force || !busy) text.value = c.alpha === 0 ? "none" : c.hex.slice(1);
  };
  el.sync = () => show(); el.open = () => swatch.click(); el.link = link;
  show();
  return el;
}
