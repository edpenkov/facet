// Selection boxes and the draggable padding and gap areas on top of the site.
import { h, drag } from "./ui.js";
import { frame, rect } from "./frame.js";
import { nameOf } from "./names.js";
import { innerMargins } from "./inside.js";
import * as picks from "./picks.js";
import { isFree, isMedia, size, sizeTo } from "./place.js";
import { sel, selectEl, peers, setStyle, px, styleOf } from "./target.js";

let layer, hoverEl = null, sig = "";
const place = (n, r) => Object.assign(n.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${Math.max(0, r.w)}px`, height: `${Math.max(0, r.h)}px` });
let main = null, sizeTag = null, spaces = [], boxes = [], inner = [], innerSig = "", innerAt = 0;

// Frames cover the details being changed, so the whole layer can be switched off. The selection stays.
const BARE = "facet:bare";
let bare = false;
try { bare = localStorage.getItem(BARE) === "1"; } catch {}

export const overlay = {
  mount(el) { layer = el; sig = ""; layer.classList.toggle("bare", bare); loop(); },
  hover(el) { hoverEl = el; },
  isBare: () => bare,
  setBare(on) { bare = on; layer.classList.toggle("bare", on); try { localStorage.setItem(BARE, on ? "1" : ""); } catch {} },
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

/** Squares on the corners and bars on the sides. Pictures keep their shape, for the rest Shift does that. */
function handles(el) {
  return ["n", "e", "s", "w", "nw", "ne", "sw", "se"].map((at) => {
    const x = /e/.test(at) ? 1 : /w/.test(at) ? -1 : 0, y = /s/.test(at) ? 1 : /n/.test(at) ? -1 : 0;
    const edge = () => { const r = el.getBoundingClientRect(); return { x: x > 0 ? r.right : r.left, y: y > 0 ? r.bottom : r.top }; };
    return h("i", { class: `grab g-${at}`, onpointerdown: (e) => {
      const s = size(el), was = edge();
      let k = null, any = false;
      main.classList.add("on");
      drag(e, (dx, dy, m) => {
        if (!any && Math.hypot(dx, dy) < 2) return;
        any = true;
        let w = Math.max(1, s.w + (x * dx * (k?.x || 1)) / frame.scale), t = Math.max(1, s.h + (y * dy * (k?.y || 1)) / frame.scale);
        if (x && y && isMedia(el) !== m.shiftKey && s.h) { if (Math.abs(w / s.w - 1) > Math.abs(t / s.h - 1)) t = (w * s.h) / s.w; else w = (t * s.w) / s.h; }
        sizeTo({ ...(x ? { w } : {}), ...(y ? { h: t } : {}) });
        if (k || Math.hypot(dx, dy) < 8) return;
        // In a centred element both edges move, so it has to grow twice as fast to stay under the pointer.
        const now = edge(), n = size(el), part = (d, g) => { const r = Math.abs(g) > 2 ? Math.abs(d / g) : 1; return r > 0.35 && r < 0.65 ? 2 : 1; };
        k = { x: part(now.x - was.x, n.w - s.w), y: part(now.y - was.y, n.h - s.h) };
      }, () => main?.classList.remove("on"));
    } });
  });
}

function build() {
  main = null; layer.replaceChildren(); boxes = []; spaces = [];
  const add = (cls) => { const n = h("div", { class: `ov ${cls}` }); layer.append(n); return n; };
  boxes.push({ n: add("hover"), get: () => hoverEl !== sel.el && hoverEl });
  picks.list().forEach((p, i) => { const n = add("picked"); n.append(h("i", {}, String(i + 1))); boxes.push({ n, get: () => picks.elementOf(p) }); });
  if (!sel.el) return;
  const el = sel.el;
  peers().forEach((p) => { if (p !== sel.el) boxes.push({ n: add(sel.scope === "all" ? "peer" : "peer off"), get: () => p }); });
  main = add("main"); sizeTag = h("small");
  const tag = h("span", { class: nameOf(el).comp ? "c" : "", draggable: "true", title: "Drag into a chat", onclick: () => selectEl(null), ondragstart: (e) => picks.dragRefs(e, [picks.refOf(el)]), ondragend: picks.dragEnd }, nameOf(el).name);
  main.append(tag, sizeTag, ...(isFree(el) ? handles(el) : []));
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
      if (!sel.el) return; // a quick second click, before the areas are redrawn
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
  if (!frame.ready) return;
  const g = sel.el?.isConnected ? gaps(sel.el) : [];
  // Looking through the block is not free, so do it when the selection changes and a few times a second.
  if (sel.el !== inner.of || performance.now() - innerAt > 300) {
    inner = innerMargins(); inner.of = sel.el; innerAt = performance.now();
    innerSig = inner.map((m) => m.el.dataset.tw + m.side).join();
  }
  const next = [innerSig, sel.el?.isConnected && isFree(sel.el), sel.tw, sel.index, sel.scope, peers().length, g.map((x) => x.axis).join(), picks.list().map((p) => p.page + p.tw + p.index).join()].join("|");
  if (next !== sig) { if (layer.querySelector(".on")) return; sig = next; build(); }
  for (const b of boxes) { const el = b.get(); b.n.hidden = !el || !el.isConnected; if (!b.n.hidden) place(b.n, b.rect ? b.rect(rect(el)) : rect(el)); }
  if (!sel.el?.isConnected) return;
  if (main) {
    const r = rect(sel.el), s = size(sel.el);
    sizeTag.textContent = `${Math.round(s.w)} × ${Math.round(s.h)}`;
    main.classList.toggle("top", r.y < 20); main.classList.toggle("low", r.y + r.h > layer.clientHeight - 20);
    main.classList.toggle("tiny", r.w < 36 || r.h < 24);
  }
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
