// Spacing on the page and its fields in the settings light each other.
import { sel } from "./target.js";

let told = null; // { from, el, prop }: the space on the page under the pointer
let panel = null;
export const mountLink = (right, show) => {
  panel = right; told = null;
  let last = null;
  const over = (f) => { if (f === last) return; last = f; show(f?.space ? { el: f.space.el(), props: f.space.all() } : null); };
  right.addEventListener("pointerover", (e) => over(e.target.closest(".field")));
  right.addEventListener("pointerleave", () => over(null));
};
/** el: whose space it is; own: the properties this field stands for; all: those that change with it. */
export const spaceOf = (field, el, own, all = own) => { field.space = { el, own, all: typeof all === "function" ? all : () => all }; return field; };

export function light() {
  panel?.querySelectorAll(".field").forEach((f) => {
    if (!f.space) return;
    const on = !!told && f.space.own.includes(told.prop) && f.space.el()?.dataset.tw === told.el.dataset.tw;
    f.classList.toggle("lit", on);
  });
}
export function tell(from, el, prop) { if (told?.el === el && told.prop === prop) { told.from = from; return; } told = { from, el, prop }; light(); }
/** Only the one that spoke last can take it back: the page is left after the area on top of it was entered. */
export function hush(from) { if (told?.from !== from) return; told = null; light(); }

/** The side of its padding that a point of the page is in. */
export function padAt(el, x, y) {
  if (!sel.el?.contains(el)) return null;
  const r = el.getBoundingClientRect(), s = el.ownerDocument.defaultView.getComputedStyle(el), n = (side) => parseFloat(s.getPropertyValue(`padding-${side}`)) || 0;
  const hit = { top: y - r.top < n("top"), bottom: r.bottom - y < n("bottom"), left: x - r.left < n("left"), right: r.right - x < n("right") };
  const side = Object.keys(hit).find((k) => hit[k]);
  return side ? `padding-${side}` : null;
}
