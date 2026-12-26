// Selection boxes and the draggable padding and gap areas on top of the site.
import { h, drag } from "./ui.js";
import { frame, rect, pages, pageNow, pageOf, SIZES } from "./frame.js";
import { nameOf } from "./names.js";
import { innerMargins, margins } from "./inside.js";
import { tell, hush } from "./link.js";
import * as picks from "./picks.js";
import * as canvas from "./canvas.js";
import * as compare from "./compare.js";
import { isFree, isMedia, size, sizeTo } from "./place.js";
import { sel, selectEl, same, twin, peers, setStyle, px, styleOf, chosen, isMany, scopeOf } from "./target.js";

let layer, hoverEl = null, sig = "", parts = {}, named = [], hint = null, glows = [];
const place = (n, r) => Object.assign(n.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${Math.max(0, r.w)}px`, height: `${Math.max(0, r.h)}px` });
let main = null, spaces = [], boxes = [], inner = [], innerSig = "", innerAt = 0;

const canPull = (el) => isFree(el) || (canvas.isCanvas() && canvas.block(el) === el);
const SIDE = 24; // px beside the page for names and handles
// Frames cover the details being changed, so the whole layer can be switched off. The selection stays.
const BARE = "facet:bare";
let bare = false;
try { bare = localStorage.getItem(BARE) === "1"; } catch {}

export const overlay = {
  mount(el) { layer = el; sig = ""; layer.classList.toggle("bare", bare); loop(); },
  hover(el) { hoverEl = el; },
  /** Light some spacing: { el, props } or null. */
  hint(h) { hint = h; },
  isBare: () => bare,
  setBare(on) { bare = on; layer.classList.toggle("bare", on); try { localStorage.setItem(BARE, on ? "1" : ""); } catch {} },
};

function gaps(el) {
  const s = styleOf(el);
  if (!/flex|grid/.test(s.display)) return [];
  const kids = [...el.children].filter((c) => { const p = frame.win.getComputedStyle(c); return c.getClientRects().length && !/absolute|fixed/.test(p.position); })
    .map((c) => ({ ...rect(c), order: +frame.win.getComputedStyle(c).order || 0, moved: canvas.isMoved(c) || canvas.isSized(c) })).sort((a, b) => a.order - b.order); // neighbours as they are seen, not as they are written
  if (/flex/.test(s.display) && /reverse/.test(s.flexDirection)) kids.reverse();
  const out = [];
  for (let i = 1; i < kids.length; i++) {
    const a = kids[i - 1], b = kids[i];
    if (a.moved || b.moved) continue; // dragged away on the canvas, so this is not the gap any more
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

/** Pull an edge on the canvas. The opposite edge stays where it is, and so does everything around. */
function stretch(e, el, x, y) {
  const s = size(el), from = canvas.offset(el), box = canvas.boxOf(el, true), stick = canvas.sticky();
  let any = false;
  main.classList.add("on"); canvas.setMoving("size");
  drag(e, (dx, dy, m) => {
    if (!any && Math.hypot(dx, dy) < 2) return;
    any = true;
    const both = x && y && isMedia(el) !== m.shiftKey && s.h;
    [dx, dy] = stick(x ? dx / frame.scale : 0, y ? dy / frame.scale : 0, (a, b) => (both ? [a, b] : canvas.snapEdge(el, box, a, b, x, y)));
    let w = Math.max(1, s.w + x * dx), t = Math.max(1, s.h + y * dy);
    if (both) { if (Math.abs(w / s.w - 1) > Math.abs(t / s.h - 1)) t = (w * s.h) / s.w; else w = (t * s.w) / s.h; }
    canvas.resize({ ...(x && { w }), ...(y && { h: t }) }, el);
    if (x < 0 || y < 0) canvas.put(from.x + (x < 0 ? Math.round(s.w) - Math.round(w) : 0), from.y + (y < 0 ? Math.round(s.h) - Math.round(t) : 0), el);
  }, () => { main?.classList.remove("on"); canvas.setMoving(false); });
}
/** Squares on the corners and bars on the sides. Pictures keep their shape, for the rest Shift does that. */
function handles(el) {
  const loose = !isFree(el);
  return ["n", "e", "s", "w", "nw", "ne", "sw", "se"].map((at) => {
    const x = /e/.test(at) ? 1 : /w/.test(at) ? -1 : 0, y = /s/.test(at) ? 1 : /n/.test(at) ? -1 : 0;
    const edge = () => { const r = el.getBoundingClientRect(); return { x: x > 0 ? r.right : r.left, y: y > 0 ? r.bottom : r.top }; };
    return h("i", { class: `grab g-${at}`, onpointerdown: (e) => {
      if (loose) return stretch(e, el, x, y);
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

const SIDES = ["top", "right", "bottom", "left"];
/** The margin on one side as an area on the stage, at least so many px thick. */
function outer(el, side, least = 0) {
  const r = rect(el), v = Math.max(least, px(`margin-${side}`, el) * frame.scale);
  return { top: { ...r, y: r.y - v, h: v }, bottom: { ...r, y: r.y + r.h, h: v }, left: { ...r, x: r.x - v, w: v }, right: { ...r, x: r.x + r.w, w: v } }[side];
}
/** All areas that belong to a property of an element. */
function areas(el, prop) {
  const [box, side] = prop.split("-");
  if (side === "gap") return gaps(el).filter((g) => g.axis === box);
  if (box === "margin") return [outer(el, side, 3)];
  const a = pads(el).find((p) => p.side === side), tall = /top|bottom/.test(side), least = (n) => Math.max(3, n);
  return [tall ? { ...a, h: least(a.h) } : { ...a, w: least(a.w) }];
}
/** What the field under the pointer stands for, on every copy that changes with it. */
function glow() {
  const list = [];
  if (hint?.el?.isConnected && sel.el) {
    const all = hint.el === sel.el ? [sel.el] : same(hint.el.dataset.tw).filter((n) => sel.el.contains(n)).slice(0, 12);
    if (sel.screen === "both") for (const p of pages) if (p !== pageNow()) all.push(...all.map((n) => twin(n, p)).filter(Boolean));
    for (const el of all) for (const prop of hint.props) for (const a of areas(el, prop)) list.push({ el, prop, a });
  }
  while (glows.length < list.length) { const b = h("b"), n = h("div", { class: "ov space" }, b); glows.push({ n, b }); }
  glows.forEach(({ n, b }, i) => {
    const x = list[i];
    n.hidden = !x;
    if (!x) return;
    const to = parts[pageOf(x.el).mode], ew = /left|right|column/.test(x.prop);
    if (n.parentNode !== to) to.append(n);
    n.className = `ov space glow ${ew ? "ew" : "ns"}`;
    place(n, x.a); b.textContent = Math.round(px(x.prop, x.el));
  });
}
/** The lines an element sticks to while it is dragged on the canvas. */
let lines = [];
function rule() {
  const list = canvas.guides, p = pageNow(), s = frame.scale;
  while (lines.length < list.length) lines.push(h("div", { class: "ov guide" }));
  lines.forEach((n, i) => {
    const g = list[i];
    n.hidden = !g;
    if (!g) return;
    if (n.parentNode !== parts[p.mode]) parts[p.mode].append(n);
    const x = (v) => p.x + (v - p.win.scrollX) * s, y = (v) => p.y + (v - p.win.scrollY) * s;
    place(n, g.x != null ? { x: x(g.x) - .5, y: y(g.from), w: 1, h: (g.to - g.from) * s } : { x: x(g.from), y: y(g.y) - .5, w: (g.to - g.from) * s, h: 1 });
  });
}
/** How far it is to what is around, as in a drawing program. */
let tapes = [];
function tape() {
  const list = canvas.distances(), p = pageNow(), s = frame.scale;
  while (tapes.length < list.length) { const b = h("b"); tapes.push({ b, n: h("div", { class: "ov tape" }, b) }); }
  tapes.forEach(({ n, b }, i) => {
    const d = list[i];
    n.hidden = !d;
    if (!d) return;
    if (n.parentNode !== parts[p.mode]) parts[p.mode].append(n);
    const wide = /left|right/.test(d.side), from = /left|top/.test(d.side) ? d.edge - d.px : d.edge, x = (v) => p.x + (v - p.win.scrollX) * s, y = (v) => p.y + (v - p.win.scrollY) * s;
    n.className = `ov tape ${wide ? "ew" : "ns"}`;
    place(n, wide ? { x: x(from), y: y(d.at) - .5, w: d.px * s, h: 1 } : { x: x(d.at) - .5, y: y(from), w: 1, h: d.px * s });
    b.textContent = Math.round(d.px);
  });
}
/** A light frame around everything that a line leads to, because a block often has nothing to see on the page. */
let aims = [];
function aim() {
  const p = pageNow(), s = frame.scale, list = new Map([...canvas.guides.map((g) => g.box), ...canvas.distances().map((d) => d.to)].map((b) => [[b.x, b.y, b.w, b.h].map(Math.round).join(), b]));
  const boxes = [...list.values()];
  while (aims.length < boxes.length) aims.push(h("div", { class: "ov aim" }));
  aims.forEach((n, i) => {
    const b = boxes[i];
    n.hidden = !b;
    if (!b) return;
    if (n.parentNode !== parts[p.mode]) parts[p.mode].append(n);
    place(n, { x: p.x + (b.x - p.win.scrollX) * s, y: p.y + (b.y - p.win.scrollY) * s, w: b.w * s, h: b.h * s });
  });
}
/** Where things were put and where they are now: a dashed frame, a frame and a line between them. */
let marks = [];
const arrows = (d) => [d.x && `${d.x > 0 ? "\u2192" : "\u2190"} ${Math.abs(d.x)}`, d.y && `${d.y > 0 ? "\u2193" : "\u2191"} ${Math.abs(d.y)}`, d.w && `W ${d.w > 0 ? "+" : ""}${d.w}`, d.h && `H ${d.h > 0 ? "+" : ""}${d.h}`].filter(Boolean).join("  ");
function tellApart() {
  const list = compare.isShown() ? compare.results() : [], s = frame.scale;
  while (marks.length < list.length) { const b = h("b"), n = h("div", { class: "ov real" }, b); marks.push({ n, b, was: h("div", { class: "ov put" }), line: h("div", { class: "ov way" }) }); }
  marks.forEach(({ n, b, was, line }, i) => {
    const f = list[i], p = f && pages.find((x) => x.mode === f.mode), off = !!f && (!f.by || compare.far(f.by) > compare.FINE);
    n.hidden = !f?.now; was.hidden = line.hidden = !off;
    if (!f) return;
    const to = parts[f.mode];
    if (n.parentNode !== to) to.append(was, line, n);
    const on = (r) => ({ x: p.x + (r.x - p.win.scrollX) * s, y: p.y + (r.y - p.win.scrollY) * s, w: r.w * s, h: r.h * s });
    const a = on(f.box), kind = `${off ? " off" : ""}${f.mine ? " mine" : ""}`;
    was.className = `ov put${kind}`; place(was, a);
    was.textContent = f.now ? "" : "not found";
    if (!f.now) { line.hidden = true; return; }
    n.className = `ov real${kind}`; place(n, on(f.now));
    b.textContent = off ? arrows(f.by) : "in place";
    const c = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, dx = f.by.x * s, dy = f.by.y * s;
    line.className = `ov way${kind}`;
    Object.assign(line.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${Math.hypot(dx, dy)}px`, transform: `rotate(${Math.atan2(dy, dx)}rad)` });
  });
}
/** An area says which property it stands for while the pointer is on it. */
const speaks = (n, el, prop) => { n.addEventListener("pointerenter", () => tell("area", el, prop)); n.addEventListener("pointerleave", () => hush("area")); };

function build() {
  glows = []; lines = []; tapes = []; aims = []; marks = []; hush("area");
  main = null; boxes = []; spaces = []; named = [];
  // Each page has its own part of the layer, so that nothing reaches out of it.
  parts = Object.fromEntries(pages.map((p) => [p.mode, h("div", { class: "part-of" })]));
  layer.replaceChildren(...Object.values(parts));
  const here = parts[frame.mode], add = (cls, to = here) => { const n = h("div", { class: `ov ${cls}` }); to.append(n); return n; };
  for (const p of pages) boxes.push({ n: add("hover", parts[p.mode]), get: () => hoverEl !== sel.el && hoverEl?.ownerDocument === p.doc && hoverEl });
  picks.list().forEach((p, i) => { const n = add("picked"); n.append(h("i", {}, String(i + 1))); boxes.push({ n, get: () => picks.elementOf(p) }); });
  if (!sel.el) return;
  const el = sel.el;
  if (isMany()) {
    // Several: a frame for each, and nothing to pull or to change the spacing with.
    const list = chosen(), other = pages.find((p) => p !== pageNow());
    for (const n of list) {
      if (scopeOf(n) === "all") for (const c of same(n.dataset.tw)) if (!list.includes(c)) boxes.push({ n: add("peer"), get: () => c });
      boxes.push({ n: add("main"), get: () => n });
      if (other && /auto|both/.test(sel.screen)) boxes.push({ n: add(sel.screen === "both" ? "main" : "faint", parts[other.mode]), get: () => twin(n, other) });
    }
    return;
  }
  peers().forEach((p) => { if (p !== sel.el) boxes.push({ n: add(sel.scope === "all" ? "peer" : "peer off"), get: () => p }); });
  // Changes for both screens select the element on both pages. With Auto it depends on the property, so there the other page has only a faint frame.
  const other = pages.find((p) => p !== pageNow()), there = () => twin(el, other);
  if (other && sel.screen === "auto") boxes.push({ n: add("faint", parts[other.mode]), get: there });
  if (other && sel.screen === "both") {
    const n = add("main", parts[other.mode]), size = h("small");
    n.append(h("span", { class: nameOf(el).comp ? "c" : "" }, nameOf(el).name), size);
    boxes.push({ n, get: there }); named.push({ n, size, get: there, p: other });
  }
  main = add("main"); const sizeTag = h("small");
  named.push({ n: main, size: sizeTag, get: () => sel.el, p: pageNow() });
  const tag = h("span", { class: nameOf(el).comp ? "c" : "", draggable: "true", title: "Drag into a chat", onclick: () => selectEl(null), ondragstart: (e) => picks.dragRefs(e, [picks.refOf(el)]), ondragend: picks.dragEnd }, nameOf(el).name);
  main.append(tag, sizeTag, ...(canPull(el) ? handles(el) : []));
  boxes.push({ n: main, get: () => sel.el });

  inner.forEach(({ el, side }) => {
    const prop = `margin-${side}`, tall = /top|bottom/.test(side), before = /top|left/.test(side), val = h("b");
    const n = h("div", { class: `ov inset ${tall ? "ns" : "ew"}`, title: `${nameOf(el).name}: drag to change the ${side} margin`, onpointerdown: (e) => {
      const from = px(prop, el);
      pull(e, n, (dx, dy) => setStyle({ [prop]: `${Math.max(0, Math.round(from + (tall ? dy : dx) / frame.scale))}px` }, {}, el));
    } }, val);
    here.append(n); speaks(n, el, prop);
    boxes.push({ n, get: () => el, rect: (r) => {
      const px0 = Math.max(0, px(prop, el)), v = Math.max(6, px0 * frame.scale); // thin ones stay easy to grab
      val.textContent = Math.round(px0);
      return tall ? { ...r, y: before ? r.y - v : r.y + r.h, h: v } : { ...r, x: before ? r.x - v : r.x + r.w, w: v };
    } });
  });

  // The margins of the element itself, seen only under the pointer.
  for (const side of SIDES) {
    const prop = `margin-${side}`, tall = /top|bottom/.test(side), val = h("b");
    const n = h("div", { class: `ov space own ${tall ? "ns" : "ew"}`, title: "Drag to change the margin. Alt: both sides, Shift: all sides", onpointerdown: (e) => {
      const from = px(prop);
      pull(e, n, (dx, dy, m) => { const v = `${Math.max(0, Math.round(from + (tall ? dy : dx) / frame.scale))}px`, sides = m.shiftKey ? SIDES : m.altKey ? (tall ? ["top", "bottom"] : ["left", "right"]) : [side]; setStyle(Object.fromEntries(sides.map((k) => [`margin-${k}`, v]))); });
    } }, val);
    here.append(n); speaks(n, el, prop);
    spaces.push({ n, val, prop, kind: "own", side, horizontal: !tall });
  }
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
    here.append(n); speaks(n, el, prop);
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
  const next = [innerSig, sel.el?.isConnected && canPull(sel.el), sel.tw, sel.index, sel.scope, sel.screen, frame.mode, peers().length, isMany() && chosen().map((n) => n.dataset.tw + same(n.dataset.tw).indexOf(n) + scopeOf(n)).join(), g.map((x) => x.axis).join(), picks.list().map((p) => p.page + p.tw + p.index).join()].join("|");
  if (next !== sig) { if (layer.querySelector(".on")) return; sig = next; build(); }
  // Parts that are scrolled out of the page, or stand out of it, do not cover what is around it.
  for (const p of pages) {
    const n = parts[p.mode], clip = `inset(${Math.max(0, p.y)}px ${Math.max(0, layer.clientWidth - p.x - SIZES[p.mode] * frame.scale - SIDE)}px ${Math.max(0, layer.clientHeight - p.y - p.h * frame.scale)}px ${Math.max(0, p.x - SIDE)}px)`;
    if (n.clip !== clip) n.style.clipPath = n.clip = clip;
  }
  for (const b of boxes) { const el = b.get(); b.n.hidden = !el || !el.isConnected; if (!b.n.hidden) place(b.n, b.rect ? b.rect(rect(el)) : rect(el)); }
  layer.classList.toggle("moving", canvas.isMoving());
  glow(); rule(); tape(); aim(); tellApart();
  if (!sel.el?.isConnected) return;
  for (const { n, size: tag, get, p } of named) {
    const el = get();
    if (!el) continue;
    const r = rect(el), s = size(el);
    tag.textContent = `${Math.round(s.w)} × ${Math.round(s.h)}`;
    n.classList.toggle("top", r.y - Math.max(0, p.y) < 20); n.classList.toggle("low", r.y + r.h > Math.min(layer.clientHeight, p.y + p.h * frame.scale) - 20);
    n.classList.toggle("tiny", r.w < 36 || r.h < 24);
  }
  const p = pads(sel.el), own = margins(sel.el);
  let gi = 0, pi = 0;
  for (const s of spaces) {
    const r = s.kind === "own" ? (own[s.side] > 0 || s.n.classList.contains("on")) && outer(sel.el, s.side) : s.kind === "gap" ? g[gi++] : p[pi++];
    if (!r) { s.n.hidden = true; continue; }
    const thin = 6, q = { ...r };
    if (s.horizontal && q.w < thin) { q.x -= (thin - q.w) / 2; q.w = thin; }
    if (!s.horizontal && q.h < thin) { q.y -= (thin - q.h) / 2; q.h = thin; }
    s.n.hidden = q.w <= 0 || q.h <= 0;
    place(s.n, q);
    s.val.textContent = Math.round(px(s.prop));
    s.n.classList.toggle("zero", s.val.textContent === "0");
  }
}
