import { frame } from "./frame.js";
import { h } from "./ui.js";
const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
/** Any CSS colour, including oklch and lab, to { hex, alpha }. */
export function toHex(c) {
  ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return { hex: "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join(""), alpha: a / 255 };
}
/** Colour tokens the site defines, e.g. --color-ink. */
export function tokens() {
  const out = new Map();
  const walk = (rules) => { for (const r of rules) { if (r.style) for (const p of r.style) if (p.startsWith("--color-")) out.set(p, r.style.getPropertyValue(p).trim()); if (r.cssRules) walk(r.cssRules); } };
  for (const s of frame.doc.styleSheets) { try { walk(s.cssRules); } catch {} }
  return [...out].map(([name, value]) => ({ name, value }));
}
/** Swatch plus typed value. get returns any CSS colour, set gets what was picked or typed. */
export function colorField({ label, title = label, get, set }) {
  const swatch = h("input", { type: "color", "aria-label": title, oninput: () => set(swatch.value) });
  const text = h("input", { class: "num", "aria-label": `${title} value`, spellcheck: "false" });
  text.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") text.blur(); });
  let dirty = false;
  text.addEventListener("input", () => { dirty = true; });
  text.pending = () => dirty;
  text.redraw = () => { dirty = false; show(true); text.select(); };
  text.addEventListener("change", () => { if (!dirty) return; dirty = false; const v = text.value.trim(); if (CSS.supports("color", v)) set(v); else show(true); });
  const el = h("div", { class: "field" }, label, swatch, text);
  const show = (force) => { const v = get(); if (!v) return; const c = toHex(v); swatch.value = c.hex; swatch.classList.toggle("none", c.alpha === 0); if (force || text.getRootNode().activeElement !== text) text.value = c.alpha === 0 ? "none" : c.hex; };
  el.sync = () => show();
  show();
  return el;
}
