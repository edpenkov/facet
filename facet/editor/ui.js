// Tiny UI kit. Every field has a getter, and sync() refreshes it without losing focus.
import { hold } from "./state.js";

export function h(tag, props = {}, ...kids) {
  const el = tag === "svg" || tag === "path" || tag === "line" || tag === "circle" ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k === "value") el.value = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
}

export const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

/** Follow the pointer until release. Everything inside counts as one undo step. */
export function drag(e, onMove, onEnd) {
  e.preventDefault();
  e.stopPropagation();
  const x = e.clientX, y = e.clientY, el = e.currentTarget;
  el.setPointerCapture(e.pointerId);
  hold(true);
  const move = (m) => onMove(m.clientX - x, m.clientY - y, m);
  const up = () => {
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    hold(false);
    onEnd?.();
  };
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
}

export function numberField({ label, title, get, set, step = 1, min = -Infinity, max = Infinity, unit = "", digits = 2 }) {
  const input = h("input", { class: "num", "aria-label": title || label, spellcheck: "false" });
  const clamp = (n) => round(Math.min(max, Math.max(min, n)), digits);
  const show = () => { const v = get(); input.value = v == null ? "" : `${round(v, digits)}${unit}`; };
  let dirty = false; // only typed values are saved, never a leftover one
  const commit = () => { if (!dirty) return show(); dirty = false; const n = parseFloat(input.value.replace(",", ".")); if (!Number.isNaN(n) && clamp(n) !== round(get() ?? NaN, digits)) set(clamp(n)); show(); };
  input.addEventListener("input", () => { dirty = true; });
  input.addEventListener("focus", () => input.select());
  input.addEventListener("blur", commit);
  input.pending = () => dirty; // typed, not saved yet
  input.redraw = () => { dirty = false; show(); input.select(); };
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") { commit(); input.select(); }
    if (e.key === "Escape") { dirty = false; show(); input.blur(); }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      dirty = false;
      set(clamp((parseFloat(input.value) || 0) + step * (e.shiftKey ? 10 : 1) * (e.key === "ArrowUp" ? 1 : -1)));
      show(); input.select();
    }
  });
  const handle = h("span", { class: "scrub", title: `${title || label}: drag to change`, onpointerdown: (e) => { const from = get() || 0; drag(e, (dx, _, m) => { set(clamp(from + Math.round(dx / 2) * step * (m.shiftKey ? 10 : 1))); }); } }, label);
  const el = h("label", { class: "field" }, handle, input);
  el.sync = () => { if (input.getRootNode().activeElement !== input) show(); };
  show();
  return el;
}

export function segmented({ options, get, set, label }) {
  const btns = options.map((o) => h("button", { type: "button", title: o.title || o.label, "aria-label": o.title || o.label, onclick: () => set(o.value) }, o.icon || o.label));
  const el = h("div", { class: "seg", role: "group", "aria-label": label }, btns);
  el.sync = () => { const v = get(); btns.forEach((b, i) => b.setAttribute("aria-pressed", String(options[i].value === v))); };
  el.sync();
  return el;
}

export function select({ options, get, set, label }) {
  const s = h("select", { "aria-label": label, onchange: () => set(s.value) }, options.map((o) => h("option", { value: o.value }, o.label)));
  s.addEventListener("keydown", (e) => e.stopPropagation());
  s.sync = () => { s.value = get(); };
  s.sync();
  return s;
}

/** Say which CSS properties a control edits, so that a line in Changes can lead to it. */
export const edits = (el, ...props) => { el.dataset.edits = props.join(" "); return el; };
export const controlFor = (root, prop) => root.querySelector(`[data-edits~="${prop}"]`);
/** Bring a control into view, put the cursor in it and blink once. */
export function focusControl(el) {
  el.scrollIntoView({ block: "center" });
  const field = el.matches("button, textarea, select") ? el : el.querySelector("input:not([type=color]), textarea, [aria-pressed=true]") || el.querySelector("button");
  field?.focus({ preventScroll: true });
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 1200);
}

export const section = (title, ...kids) => h("section", { class: "sec" }, h("h3", {}, title), ...kids);
export const row = (...kids) => h("div", { class: "row" }, ...kids);
export const icon = (d) => h("svg", { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, h("path", { d }));
export const syncAll = (root) => root.querySelectorAll("*").forEach((n) => n.sync?.());
