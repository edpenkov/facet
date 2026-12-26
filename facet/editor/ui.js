// Tiny UI kit. Every field has a getter, and sync() refreshes it without losing focus.
import * as state from "./state.js";
import { sel } from "./target.js";
import { frame } from "./frame.js";
import { play } from "./sound.js";
const { hold } = state;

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

/** Number with a small mark and a wedge for its place between the limits. Drag anywhere to change it, click to type. */
export function numberField({ label, title, get, set, step = 1, min = -Infinity, max = Infinity, range = [min, max], unit = "", digits = 2 }) {
  const input = h("input", { class: "num", "aria-label": title || label, spellcheck: "false" });
  const [lo, hi] = range, ruled = Number.isFinite(lo) && Number.isFinite(hi);
  const zeros = h("b"), rest = h("span"), ghost = h("span", { class: "zeros", "aria-hidden": "true" }, zeros, rest);
  const scale = ruled && h("i", { class: "scale" }), ramp = ruled && h("i", { class: "ramp" });
  const clamp = (n) => round(Math.min(max, Math.max(min, n)), digits);
  const gauge = () => {
    const v = get(), part = v == null || !ruled ? 0 : Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    if (scale) scale.style.left = `calc(4px + (100% - 8px) * ${part})`;
    if (ramp) ramp.style.setProperty("--at", `${part * 100}%`);
    // Dim zeros in front keep the digits in one place while a value runs.
    zeros.textContent = ruled && v >= 0 ? "0".repeat(Math.max(0, String(Math.trunc(hi)).length - String(Math.trunc(v)).length)) : "";
    rest.textContent = input.value;
  };
  const show = () => { const v = get(); input.value = v == null ? "" : `${round(v, digits)}${unit}`; gauge(); };
  const focused = () => input.getRootNode().activeElement === input;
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
      dirty = false; play("tick");
      set(clamp((parseFloat(input.value.replace(",", ".")) || 0) + step * (e.shiftKey ? 10 : 1) * (e.key === "ArrowUp" ? 1 : -1)));
      show(); input.select();
    }
  });
  const grab = (e) => {
    if (e.button || (focused() && e.target === input)) return;
    el.getRootNode().activeElement?.blur?.(); // save what was typed elsewhere
    const from = get() || 0;
    let moved = false;
    drag(e, (d, _, m) => {
      if (!moved && Math.abs(d) < 3) return;
      moved = true; el.classList.add("on");
      const next = clamp(from + Math.round(d / 2) * step * (m.shiftKey ? 10 : 1));
      if (next !== round(get() ?? NaN, digits)) set(next);
    }, () => { el.classList.remove("on"); if (!moved) input.focus(); });
  };
  const el = h("div", { class: "field", title: `${title || label}: drag to change, click to type`, onpointerdown: grab, onmousedown: (e) => { if (!(focused() && e.target === input)) e.preventDefault(); } }, ramp, scale, label && h("span", { class: "name" }, label), h("span", { class: "value" }, ghost, input));
  el.sync = () => { if (focused()) gauge(); else show(); };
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
export const edits = (el, ...props) => {
  el.dataset.edits = props.join(" ");
  if (!el.classList.contains("field")) return el;
  // A dot says that the value is not what the code has. A click on it takes the change back.
  const mine = () => changesOf(props).map((e) => e.key), base = el.sync;
  const dot = h("button", { type: "button", class: "dot", title: "Changed. Click to take it back", "aria-label": "Take this change back", onpointerdown: (e) => e.stopPropagation(), onclick: () => state.remove(mine()) });
  const name = el.querySelector(".name");
  if (name) name.after(dot); else el.append(dot);
  el.sync = () => { base(); dot.hidden = !mine().length; };
  dot.hidden = !mine().length;
  return el;
};
const changesOf = (props) => state.all().filter((e) => e.kind === "style" && e.tw === sel.tw && (e.scope === "all" || e.index === sel.index) && (e.screen === "both" || e.screen === frame.mode) && props.includes(e.prop));
export const controlFor = (root, prop) => root.querySelector(`[data-edits~="${prop}"]`);
/** Bring a control into view, put the cursor in it and blink once. */
export function focusControl(el) {
  el.closest(".sec.shut")?.unfold();
  el.scrollIntoView({ block: "center" });
  const field = el.matches("button, textarea, select") ? el : el.querySelector("input:not([type=color]), textarea, [aria-pressed=true]") || el.querySelector("button");
  field?.focus({ preventScroll: true });
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 1200);
}

const shut = new Set();
/** A part of the right panel. Folds, and shows how many of its values were changed. */
export function section(title, ...kids) {
  const count = h("small"), fold = (on) => { on ? shut.add(title) : shut.delete(title); el.classList.toggle("shut", on); head.setAttribute("aria-expanded", String(!on)); };
  const head = h("button", { type: "button", class: "sechead", onclick: () => fold(!shut.has(title)) }, h("span", {}, title), count, icon("M5 6.5 8 9.5 11 6.5"));
  const el = h("section", { class: "sec fold" }, h("h3", {}, head), h("div", { class: "foldbox" }, h("div", { class: "secbody" }, ...kids)));
  el.unfold = () => fold(false);
  el.sync = () => { const n = new Set(changesOf([...el.querySelectorAll("[data-edits]")].flatMap((x) => x.dataset.edits.split(" "))).map((e) => e.key)).size; count.hidden = !n; count.textContent = String(n).padStart(2, "0"); };
  fold(shut.has(title)); el.sync();
  return el;
}
export const row = (...kids) => h("div", { class: "row" }, ...kids);
/** Lines are 1 px and sit on whole pixels: a picture is always drawn in its own size. */
export const icon = (d, size = 16) => h("svg", { viewBox: `0 0 ${size} ${size}`, width: size, height: size, fill: "none", stroke: "currentColor", "stroke-width": 1 }, h("path", { d }));
export const syncAll = (root) => root.querySelectorAll("*").forEach((n) => n.sync?.());
/** Title of a small part, with a line and a plus while there is nothing in it. */
export function part(name, add) {
  const plus = add && h("button", { type: "button", class: "plus", title: `Add ${name.toLowerCase()}`, "aria-label": `Add ${name.toLowerCase()}`, onclick: add }, icon("M8 3.5v9M3.5 8h9"));
  const el = h("div", { class: "part" }, h("span", {}, name), plus);
  el.plus = plus;
  return el;
}
