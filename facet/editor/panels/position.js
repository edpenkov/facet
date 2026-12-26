import { drag, edits, h, numberField, row, section } from "../ui.js";
import { setStyle, px } from "../target.js";
import { CORNERS, moveTo, radius, shift, size, sizeTo, spot, start } from "../place.js";

const all = CORNERS.map((c) => `border-${c}-radius`);
const round = (corners, v) => setStyle(Object.fromEntries(corners.map((c) => [`border-${c}-radius`, `${v}px`])));

/** The element as a small frame: corners are its radius, dots are its place in the parent. */
function frameBox() {
  const cell = (c) => { const f = numberField({ label: "", title: `Radius ${c.replace("-", " ")}`, min: 0, digits: 0, get: () => radius(c), set: (v) => round([c], v) }); f.classList.add("cell", `at-${c}`); return edits(f, `border-${c}-radius`); };
  const grip = (c) => h("i", { class: `grip at-${c}`, title: "Drag to round this corner", onpointerdown: (e) => { const from = radius(c), s = /left/.test(c) ? 1 : -1; drag(e, (dx) => round([c], Math.max(0, Math.round(from + dx * s)))); } });
  const dots = [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => h("button", { type: "button", onclick: () => moveTo(x, y), "aria-label": `Place ${["left", "centre", "right"][x]}, ${["top", "middle", "bottom"][y]}` })));
  const shape = h("div", { class: "shape" }, CORNERS.map(grip), h("div", { class: "spots" }, dots));
  const el = h("div", { class: "box place" }, CORNERS.map(cell), shape);
  el.sync = () => {
    const s = size(), k = 150 / Math.max(s.w, 1), at = spot(), none = at.x == null && at.y == null;
    CORNERS.forEach((c) => { shape.style.setProperty(`border-${c}-radius`, `${Math.min(48, radius(c) * Math.max(k, .5))}px`); });
    dots.forEach((d, i) => { d.disabled = none; d.title = none ? "Fills its parent, there is no room to move" : d.getAttribute("aria-label"); d.setAttribute("aria-pressed", String(!none && (at.x ?? 1) === i % 3 && (at.y ?? 1) === ((i / 3) | 0))); });
  };
  el.sync();
  return el;
}

export function positionPanel() {
  const go = (axis) => (v) => { const s = start(); if (s) shift(s, axis === "x" ? v - s.x : 0, axis === "y" ? v - s.y : 0); };
  // On the canvas X and Y are the way the element was dragged from its own place.
  const at = (axis, side) => () => { const s = start(); return s?.loose ? s[axis] : px(side); };
  return section("Position",
    row(edits(numberField({ label: "X", title: "Moved sideways by", digits: 0, get: at("x", "left"), set: go("x") }), "left", "right", "position", "moved"), edits(numberField({ label: "Y", title: "Moved down by", digits: 0, get: at("y", "top"), set: go("y") }), "top", "bottom")),
    row(edits(numberField({ label: "W", title: "Width", min: 0, digits: 0, unit: "px", get: () => size().w, set: (w) => sizeTo({ w }) }), "width", "max-width", "min-width", "flex-grow", "flex-basis", "resized"), edits(numberField({ label: "H", title: "Height", min: 0, digits: 0, unit: "px", get: () => size().h, set: (v) => sizeTo({ h: v }) }), "height", "max-height", "min-height")),
    frameBox(),
    edits(numberField({ label: "Corner radius", min: 0, range: [0, 100], digits: 0, get: () => radius("top-left"), set: (v) => round(CORNERS, v) }), "border-radius", ...all));
}
