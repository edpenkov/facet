// Selection boxes and the draggable padding and gap areas on top of the site.
import { h, drag } from "./ui.js";
import * as state from "./state.js";
import { isTrying } from "./preview.js";
import { frame, rect } from "./frame.js";
import { nameOf } from "./names.js";
import { innerMargins } from "./inside.js";
import * as picks from "./picks.js";
import { sel, selectEl, peers, setStyle, px, styleOf } from "./target.js";

let layer, hoverEl = null, sig = "";
const place = (n, r) => Object.assign(n.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${Math.max(0, r.w)}px`, height: `${Math.max(0, r.h)}px` });
let spaces = [], boxes = [], inner = [], innerSig = "", innerAt = 0;

// The frame covers the very details being changed, so it steps aside during a change and comes back after a pause.
const PAUSE = 700;
let changedAt = -PAUSE, busy = false;
state.subscribe(() => { changedAt = performance.now(); });
function stepAside() {
  busy = isTrying() || performance.now() - changedAt < PAUSE || (busy && state.isHeld());
  layer.classList.toggle("busy", busy);
}

export const overlay = {
  mount(el) { layer = el; sig = ""; loop(); },
  hover(el) { hoverEl = el; },
};

function gaps(el) {
  const s = styleOf(el);
  if (!/flex|grid/.test(s.display)) return [];
  const kids = [...el.children].filter((c) => { const p = frame.win.getComputedStyle(c); return c.getClientRects().length && !/absolute|fixed/.test(p.position); }).map(rect);
  const out = [];
  for (let i = 1; i < kids.length; i++) {
    const a = kids[i - 1], b = kids[i];
    if (b.x >= a.x + a.w - 1) out.push({ axis: "column", x: a.x + a.w, y: Math.min(a.y, b.y), w: b.x - a.x - a.w, h: Math.max(a.y + a.h, b.y + b.h) - Math.min(a.y, b.y) });
    else if (b.y >= a.y + a.h - 1) { const p = rect(el); out.push({ axis: "row", x: p.x, y: a.y + a.h, w: p.w, h: b.y - a.y - a.h }); }
  }
  return out;
}

function pads(el) {
  const r = rect(el), k = frame.scale, p = Object.fromEntries(["top", "right", "bottom", "left"].map((s) => [s, px(`padding-${s}`, el) * k]));
  return [
    { side: "top", x: r.x, y: r.y, w: r.w, h: p.top }, { side: "bottom", x: r.x, y: r.y + r.h - p.bottom, w: r.w, h: p.bottom },
    { side: "left", x: r.x, y: r.y + p.top, w: p.left, h: r.h - p.top - p.bottom }, { side: "right", x: r.x + r.w - p.right, y: r.y + p.top, w: p.right, h: r.h - p.top - p.bottom },
  ];
}

/** Drag a zone. A plain click on it counts as a click on the selected element and lets go of it. */
function pull(e, n, onMove) {
  let moved = false;
  n.classList.add("on");
  drag(e, (dx, dy, m) => { if (moved || Math.hypot(dx, dy) > 2) { moved = true; onMove(dx, dy, m); } }, () => { n.classList.remove("on"); if (!moved) selectEl(null); });
}

function build() {
  layer.replaceChildren(); boxes = []; spaces = [];
  const add = (cls) => { const n = h("div", { class: `ov ${cls}` }); layer.append(n); return n; };
  boxes.push({ n: add("hover"), get: () => hoverEl !== sel.el && hoverEl });
  picks.list().forEach((p, i) => { const n = add("picked"); n.append(h("i", {}, String(i + 1))); boxes.push({ n, get: () => picks.elementOf(p) }); });
  if (!sel.el) return;
  const el = sel.el;
  peers().forEach((p) => { if (p !== sel.el) boxes.push({ n: add(sel.scope === "all" ? "peer" : "peer off"), get: () => p }); });
  const main = add("main"), tag = h("span", { draggable: "true", title: "Drag into a chat", onclick: () => selectEl(null), ondragstart: (e) => picks.dragRefs(e, [picks.refOf(el)]), ondragend: picks.dragEnd }, nameOf(el).name);
  main.append(tag);
  boxes.push({ n: main, get: () => sel.el });

  inner.forEach(({ el, side }) => {
    const prop = `margin-${side}`, tall = /top|bottom/.test(side), before = /top|left/.test(side), val = h("b");
    const n = h("div", { class: `ov inset ${tall ? "ns" : "ew"}`, title: `${nameOf(el).name}: drag to change the ${side} margin`, onpointerdown: (e) => {
      const from = px(prop, el);
      pull(e, n, (dx, dy) => setStyle({ [prop]: `${Math.max(0, Math.round(from + (tall ? dy : dx) / frame.scale))}px` }, {}, el));
    } }, val);
    layer.append(n);
    boxes.push({ n, get: () => el, rect: (r) => {
      const px0 = Math.max(0, px(prop, el)), v = Math.max(6, px0 * frame.scale); // thin ones stay easy to grab
      val.textContent = Math.round(px0);
      return tall ? { ...r, y: before ? r.y - v : r.y + r.h, h: v } : { ...r, x: before ? r.x - v : r.x + r.w, w: v };
    } });
  });

  const space = (data, kind) => {
    const horizontal = kind === "gap" ? data.axis === "column" : /left|right/.test(data.side);
    const prop = kind === "gap" ? `${data.axis}-gap` : `padding-${data.side}`;
    const val = h("b");
    const n = h("div", { class: `ov space ${kind} ${horizontal ? "ew" : "ns"}`, title: kind === "gap" ? "Drag to change the gap" : "Drag to change padding. Alt: both sides, Shift: all sides", onpointerdown: (e) => {
      const from = px(prop), sign = /right|bottom/.test(data.side || "") ? -1 : 1;
      pull(e, n, (dx, dy, m) => {
        const v = `${Math.max(0, Math.round(from + ((horizontal ? dx : dy) * sign) / frame.scale))}px`;
        if (kind === "gap") return setStyle({ [prop]: v });
        const sides = m.shiftKey ? ["top", "right", "bottom", "left"] : m.altKey ? (horizontal ? ["left", "right"] : ["top", "bottom"]) : [data.side];
        setStyle(Object.fromEntries(sides.map((s) => [`padding-${s}`, v])));
      });
    } }, val);
    layer.append(n);
    spaces.push({ n, val, prop, kind, horizontal });
  };
  pads(sel.el).forEach((d) => space(d, "pad"));
  gaps(sel.el).forEach((d) => space(d, "gap"));
}

function loop() {
  if (!layer?.isConnected) return;
  requestAnimationFrame(loop);
  stepAside();
  if (!frame.ready) return;
  const g = sel.el?.isConnected ? gaps(sel.el) : [];
  // Looking through the block is not free, so do it when the selection changes and a few times a second.
  if (sel.el !== inner.of || performance.now() - innerAt > 300) {
    inner = innerMargins(); inner.of = sel.el; innerAt = performance.now();
    innerSig = inner.map((m) => m.el.dataset.tw + m.side).join();
  }
  const next = [innerSig, sel.tw, sel.index, sel.scope, peers().length, g.map((x) => x.axis).join(), picks.list().map((p) => p.page + p.tw + p.index).join()].join("|");
  if (next !== sig) { if (layer.querySelector(".on")) return; sig = next; build(); }
  for (const b of boxes) { const el = b.get(); b.n.hidden = !el || !el.isConnected; if (!b.n.hidden) place(b.n, b.rect ? b.rect(rect(el)) : rect(el)); }
  if (!sel.el?.isConnected) return;
  const p = pads(sel.el);
  let gi = 0, pi = 0;
  for (const s of spaces) {
    const r = s.kind === "gap" ? g[gi++] : p[pi++];
    if (!r) { s.n.hidden = true; continue; }
    const thin = 6, q = { ...r };
    if (s.horizontal && q.w < thin) { q.x -= (thin - q.w) / 2; q.w = thin; }
    if (!s.horizontal && q.h < thin) { q.y -= (thin - q.h) / 2; q.h = thin; }
    s.n.hidden = q.w <= 0 || q.h <= 0;
    place(s.n, q);
    s.val.textContent = Math.round(px(s.prop));
  }
}
