// The side panels are as wide as you pull them. Double click on the edge brings the usual width back.
import { h, drag } from "./ui.js";

const SIDES = { left: { usual: 256, min: 230 }, right: { usual: 300, min: 270 } };
const MOST = 560, PAGE = 320, FOLD = 130; // widest panel, what the page always keeps, and where the layers turn into icons
const size = {};
const key = (side) => `facet:${side}`;
const other = (side) => (side === "left" ? "right" : "left");
const fits = (side, w) => Math.round(Math.max(SIDES[side].min, Math.min(MOST, innerWidth - PAGE - size[other(side)], w)));

/** rail: { is(), set(on) }, the layers folded into icons. */
export function mountResize(shell, rail) {
  const show = (side) => shell.style.setProperty(`--${side}`, `${size[side]}px`);
  const put = (side, w) => { size[side] = fits(side, w); show(side); };
  const save = (side) => { try { localStorage.setItem(key(side), size[side]); } catch {} };
  for (const side in SIDES) size[side] = SIDES[side].usual;
  for (const side in SIDES) { let w = 0; try { w = +localStorage.getItem(key(side)); } catch {} put(side, w || size[side]); }
  const edge = (side) => h("div", {
    class: `pull ${side}`, title: "Drag to resize, double click for the usual width",
    ondblclick: () => { if (side === "left") rail.set(false); put(side, SIDES[side].usual); save(side); },
    onpointerdown: (e) => {
      const from = side === "left" && rail.is() ? 36 : size[side];
      shell.classList.add("pulling");
      drag(e, (dx) => {
        const w = from + (side === "left" ? dx : -dx);
        if (side === "left" && dx) { rail.set(w < FOLD); if (w < FOLD) return; }
        if (dx) put(side, w);
      }, () => { shell.classList.remove("pulling"); save(side); });
    },
  });
  shell.append(edge("left"), edge("right"));
}
