// Canvas, a trial: elements are dragged freely, as in a drawing program, and nothing around them moves.
// The preview only shifts the picture of an element. At Apply its real place and what is around it are measured, and Claude rebuilds the layout from that.
import * as state from "./state.js";
import { frame, pages, SIZES, isSingle } from "./frame.js";
import { nameOf } from "./names.js";
import { sel, same, describe, setGuess, twin, chosen, isMany, scopeOf } from "./target.js";

const KEY = "facet:canvas", MOST = 140; // the longest map of the page that is sent
let on = false, moving = false;
try { on = localStorage.getItem(KEY) === "1"; } catch {}
export const isCanvas = () => on;
export function setCanvas(v) { on = v; try { localStorage.setItem(KEY, v ? "1" : ""); } catch {} }
/** moving: true while an element is dragged, "size" while it is pulled by an edge. */
export const isMoving = () => moving === true;
export const setMoving = (v) => { moving = v; if (!v) guides = []; };

const style = (el) => el.ownerDocument.defaultView.getComputedStyle(el);
const WORDS = /^(P|H[1-6]|SPAN|A|BUTTON|LABEL|IMG|VIDEO|PICTURE|SVG|CANVAS|IFRAME|INPUT|TEXTAREA|SELECT)$/i;
/** Words inside a line are moved together with their text. */
export function block(el) { while (el && style(el).display === "inline" && !/^(IMG|VIDEO|SVG|CANVAS|IFRAME)$/i.test(el.tagName) && el.parentElement?.closest("[data-tw]")) el = el.parentElement.closest("[data-tw]"); return el; }

/** Copies go together only when each one sits in its own copy of the same parent. Cards in a row, or a button used in two places, are moved one by one. */
export const together = (el, list) => list.every((n) => n === el || (n.parentElement !== el.parentElement && !!el.parentElement?.dataset.tw && n.parentElement?.dataset.tw === el.parentElement.dataset.tw));
setGuess((el) => (on && !together(el, same(el.dataset.tw)) ? "one" : "all"));

const pair = (v) => String(v).split(" ").map((n) => parseFloat(n) || 0);
const isFor = (e, el, mode, kind = "move", list = same(el.dataset.tw, el.ownerDocument)) => e.kind === kind && e.tw === el.dataset.tw && (e.screen === "both" || e.screen === mode) && (e.scope === "all" || list[e.index] === el);
const modeOf = (el) => pages.find((p) => p.doc === el.ownerDocument)?.mode;
/** The change that moved this element. One for this copy alone wins, as in the stylesheet. */
const editOf = (el, kind) => { const all = state.all().filter((e) => isFor(e, el, modeOf(el), kind)); return all.find((e) => e.scope === "one") || all[0]; };
/** How far an element was moved by hand. */
export function offset(el = sel.el) { const e = el && editOf(el); const [x, y] = e ? pair(e.to) : [0, 0]; return { x, y }; }
export const isMoved = (el = sel.el) => !!el && !!editOf(el);

export const isSized = (el = sel.el) => !!el && !!editOf(el, "size");
const isChanged = (el) => isMoved(el) || isSized(el);

/** What both kinds of change have in common. Places and sizes belong to one screen. */
function edit(el, kind, more) {
  const tw = el.dataset.tw, list = same(tw), one = scopeOf(el) === "one" && list.length > 1, index = list.indexOf(el), screen = isSingle() ? "both" : frame.mode;
  return { ...describe(el), kind, key: [kind[0], tw, one ? index : "all", screen].join("|"), scope: one ? "one" : "all", index, count: list.length, screen, ...(sel.screen === "both" && !isSingle() && { aim: "both" }), ...more };
}
/** What is moved is drawn on one screen. Both is an instruction for the agent: do it on the other screen too, in its own way. */
export function setAim(both) {
  const els = chosen(), list = state.all().filter((e) => /^(move|size)$/.test(e.kind) && !!e.aim !== both && els.some((el) => isFor(e, el, frame.mode, e.kind)));
  if (list.length) state.together(() => list.forEach(({ aim, ...e }) => state.put(both ? { ...e, aim: "both" } : e)));
}
/** Put the selected element so many px from its own place. */
export function put(x, y, el = sel.el) {
  const old = editOf(el);
  state.put(edit(el, "move", { prop: "moved", from: "0px 0px", to: `${Math.round(x)}px ${Math.round(y)}px`, base: old ? old.base : baseOf(el) }));
}
const outer = (el) => { const r = el.getBoundingClientRect(); return { w: el.offsetWidth ?? r.width, h: el.offsetHeight ?? r.height }; };
/** Give the selected element another size. A side that was never pulled stays "auto" and follows what is inside, so a text gets longer lines and a group lays itself out again. */
export function resize({ w, h }, el = sel.el) {
  const old = editOf(el, "size"), now = outer(el), [ow, oh] = old ? old.to.split(" ") : ["auto", "auto"], v = (n, was) => (n == null ? was : `${Math.max(1, Math.round(n))}px`);
  state.put(edit(el, "size", { prop: "resized", from: old ? old.from : `${Math.round(now.w)}px ${Math.round(now.h)}px`, to: `${v(w, ow)} ${v(h, oh)}` }));
}
/** The preview of new sizes on the current page. The margins take up the difference, so that for everything around the element it is as large as before.
 * show(rules) puts rules on the page; the page is measured without them, then with the new sizes, and the result is the full set. */
export function rulesFor(edits, show) {
  const list = [];
  for (const e of edits) same(e.tw).forEach((el, i) => { if (editOf(el, "size") === e) { el.setAttribute("data-tw-i", i); list.push({ el, i, e }); } });
  if (!list.length) return "";
  show("");
  for (const x of list) {
    const s = style(x.el), up = x.el.parentElement && style(x.el.parentElement);
    Object.assign(x, { was: outer(x.el), m: ["top", "right", "bottom", "left"].map((k) => parseFloat(s.getPropertyValue(`margin-${k}`)) || 0), row: up && /flex/.test(up.display) && up.flexDirection.startsWith("row"), column: up && /flex/.test(up.display) && up.flexDirection.startsWith("column") });
  }
  const rule = (x, more = "") => {
    const [w, h] = x.e.to.split(" "), q = `[data-tw="${x.e.tw}"][data-tw-i="${x.i}"]`, set = { "box-sizing": "border-box", "margin-top": `${x.m[0]}px`, "margin-left": `${x.m[3]}px` };
    if (w !== "auto") Object.assign(set, { width: w, "max-width": "none", "min-width": "0" });
    if (h !== "auto") Object.assign(set, { height: h, "max-height": "none", "min-height": "0" });
    if ((x.row && w !== "auto") || (x.column && h !== "auto")) set.flex = "0 0 auto";
    return `${q}${q}{${Object.entries(set).map(([k, v]) => `${k}:${v} !important`).join(";")}${more}}`;
  };
  show(list.map((x) => rule(x)).join("\n"));
  return list.map((x) => { const now = outer(x.el); return { x, dw: now.w - x.was.w, dh: now.h - x.was.h }; })
    .map(({ x, dw, dh }) => rule(x, `${x.e.to.startsWith("auto") ? "" : `;margin-right:${x.m[1] - dw}px !important`};margin-bottom:${x.m[2] - dh}px !important`)).join("\n");
}
export const sizesOn = (mode) => state.all().filter((e) => e.kind === "size" && (e.screen === "both" || e.screen === mode));
/** What a move is added to: the element's own position, left and top. Only what cannot be placed that way is shown with translate. */
function baseOf(el) {
  const s = style(el);
  return s.position === "sticky" || el.ownerSVGElement ? s.translate : [s.position, s.left, s.top].map((v, i) => (i && !(parseFloat(v) && s.position !== "static") ? "0px" : v)).join(" ");
}
const PLACED = /^(static|relative) (\S+) (\S+)$/;
/** The preview of a move, as CSS. Not with translate where it can be helped: GSAP copies that into its own transform, and it would stay there after undo. */
export function placeOf(base, to) {
  const at = PLACED.exec(base || ""), way = to.split(" ");
  if (at) return { position: "relative", left: `${parseFloat(at[2]) + parseFloat(way[0])}px`, top: `${parseFloat(at[3]) + parseFloat(way[1])}px`, right: "auto", bottom: "auto" };
  const own = !base || base === "none" ? [] : base.split(/ (?![^(]*\))/);
  return { translate: way.map((d, i) => (own[i] ? `calc(${own[i]} + ${d})` : d)).join(" ") };
}

/** What is seen of an element. A text without a background is as wide as its words: its box often runs to the edge of the block. */
function seen(el) {
  const r = el.getBoundingClientRect(), s = style(el);
  if (!/^(P|H[1-6]|SPAN|A|LABEL|DIV|LI|BLOCKQUOTE)$/i.test(el.tagName) || !el.textContent.trim() || el.querySelector("img,video,svg,canvas,button,input")) return r;
  if ([...el.children].some((n) => style(n).display !== "inline") || s.backgroundImage !== "none" || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor) || s.boxShadow !== "none" || ["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(s[`border${k}Width`]))) return r;
  const words = el.ownerDocument.createRange();
  words.selectNodeContents(el);
  const w = words.getBoundingClientRect();
  return w.width ? { left: w.left, top: r.top, right: w.right, bottom: r.bottom, width: w.width, height: r.height } : r;
}
export const boxOf = (el, full = isSized(el)) => { const r = full ? el.getBoundingClientRect() : seen(el), w = el.ownerDocument.defaultView; return { x: r.left + w.scrollX, y: r.top + w.scrollY, w: r.width, h: r.height }; };
/** One box around several elements. */
export function boxAround(els) {
  const all = els.map((el) => boxOf(el)), x = Math.min(...all.map((r) => r.x)), y = Math.min(...all.map((r) => r.y));
  return { x, y, w: Math.max(...all.map((r) => r.x + r.w)) - x, h: Math.max(...all.map((r) => r.y + r.h)) - y };
}
export const whole = (r) => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) });
const holds = (el) => !WORDS.test(el.tagName) && !el.closest("svg");
/** What moves along with an element: everything selected, or only itself. */
const crew = (el) => (isMany() && el === sel.el ? chosen() : [el]);
/** The block an element was dropped on: the smallest one that has its middle in it. with: what else is on the way and does not count. */
export function landing(el = sel.el, along = [el]) {
  const r = seen(el), x = r.left + r.width / 2, y = r.top + r.height / 2;
  let best = null, area = Infinity;
  for (const n of el.ownerDocument.querySelectorAll("[data-tw]")) {
    if (!holds(n) || along.some((m) => m.contains(n))) continue;
    const b = n.getBoundingClientRect(), size = b.width * b.height;
    if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom && size > 0 && (size < area || (size === area && best.contains(n)))) { best = n; area = size; }
  }
  return best;
}

// Snapping: edges and middles of the dragged element stick to those of what is around it.
const NEAR = 6; // px on the screen
export let guides = []; // lines to draw while it sticks: { x or y, from, to } in px of the page
/** The best way to line up along one axis. a: start and length of the dragged box, others: the same for the rest, each with its distance across, reach: how far it may jump. */
export function stick([at, long], others, reach) {
  let best = null;
  for (const o of others) for (const mine of [0, .5, 1]) for (const its of [0, .5, 1]) {
    if ((mine === .5) !== (its === .5)) continue; // a middle only goes with a middle
    const line = o.at + o.long * its, by = line - (at + long * mine), far = Math.abs(by);
    if (far <= reach && (!best || far < best.far - .5 || (far < best.far + .5 && o.away < best.away))) best = { by, line, far, away: o.away, o };
  }
  return best;
}
/** What the element can line up with: its own block, the block it is over, and what stands in them and beside them. */
function around(el) {
  const along = crew(el), boxes = new Map(), add = (n) => { if (n && !along.some((m) => m.contains(n)) && !boxes.has(n) && !n.closest("svg") && style(n).display !== "none" && !/absolute|fixed/.test(style(n).position)) { const r = boxOf(n); if (r.w && r.h) boxes.set(n, r); } };
  for (const up of new Set([el.parentElement, landing(el, along)])) {
    if (!up) continue;
    for (const n of up.children) add(n);
    if (up.tagName === "BODY") continue;
    for (const n of up.parentElement?.children || []) add(n);
    // Inside a block things stand on its padding, not on its edge.
    const r = boxOf(up), s = style(up), p = (k) => parseFloat(s.getPropertyValue(k)) || 0;
    boxes.set({}, { x: r.x + p("padding-left") + p("border-left-width"), y: r.y + p("padding-top") + p("border-top-width"), w: r.w - p("padding-left") - p("padding-right") - p("border-left-width") - p("border-right-width"), h: r.h - p("padding-top") - p("padding-bottom") - p("border-top-width") - p("border-bottom-width") });
  }
  return [...boxes.values()];
}
const WHILE = 250, FAST = 16; // ms to look back, and px on the screen that count as quick in that time
/** How far the pointer went lately. trail: [time, x, y], older ones are dropped. */
export function pace(trail, now) {
  while (trail.length && now - trail[0][0] > WHILE) trail.shift();
  return trail.reduce((n, t, i) => (i ? n + Math.hypot(t[1] - trail[i - 1][1], t[2] - trail[i - 1][2]) : 0), 0);
}
/** Snapping for one drag. A quick drag sticks. A very slow one goes px by px from where it is: what the last snap added stays, so nothing jumps. find(dx, dy): the drag after snapping. */
export function sticky() {
  const trail = [];
  let add = [0, 0];
  return (dx, dy, find, lock) => {
    const now = performance.now();
    trail.push([now, dx * frame.scale, dy * frame.scale]);
    if (pace(trail, now) >= FAST) { const [x, y] = find(dx, dy); add = [x - dx, y - dy]; } else guides = [];
    return [dx + (lock === "x" ? 0 : add[0]), dy + (lock === "y" ? 0 : add[1])];
  };
}
/** Line up an edge that is pulled. x, y: which edge, -1, 0 or 1. */
export function snapEdge(el, box, dx, dy, x, y) {
  const all = around(el), reach = NEAR / frame.scale, find = (at, p, l, q, m) => stick([at, 0], all.map((o) => ({ at: o[p], long: o[l], away: Math.max(0, o[q] - box[q] - box[m], box[q] - o[q] - o[m]), box: o })), reach);
  const h = x ? find(box.x + (x > 0 ? box.w : 0) + dx, "x", "w", "y", "h") : null, v = y ? find(box.y + (y > 0 ? box.h : 0) + dy, "y", "h", "x", "w") : null;
  guides = [h && { x: h.line, box: h.o.box, from: Math.min(box.y, h.o.box.y), to: Math.max(box.y + box.h, h.o.box.y + h.o.box.h) }, v && { y: v.line, box: v.o.box, from: Math.min(box.x, v.o.box.x), to: Math.max(box.x + box.w, v.o.box.x + v.o.box.w) }].filter(Boolean);
  return [dx + (h?.by || 0), dy + (v?.by || 0)];
}
/** Change a drag so that the element lines up. box: where it was when the drag began. lock: the axis that Shift holds. */
export function snap(el, box, dx, dy, lock) {
  const r = { x: box.x + dx, y: box.y + dy, w: box.w, h: box.h }, all = around(el), reach = NEAR / frame.scale;
  const apart = (a, al, b, bl) => Math.max(0, b - a - al, a - b - bl);
  const h = lock === "x" ? null : stick([r.x, r.w], all.map((o) => ({ at: o.x, long: o.w, away: apart(r.y, r.h, o.y, o.h), box: o })), reach);
  const v = lock === "y" ? null : stick([r.y, r.h], all.map((o) => ({ at: o.y, long: o.h, away: apart(r.x, r.w, o.x, o.w), box: o })), reach);
  if (h) { dx += h.by; r.x += h.by; }
  if (v) { dy += v.by; r.y += v.by; }
  guides = [h && { x: h.line, box: h.o.box, from: Math.min(r.y, h.o.box.y), to: Math.max(r.y + r.h, h.o.box.y + h.o.box.h) }, v && { y: v.line, box: v.o.box, from: Math.min(r.x, v.o.box.x), to: Math.max(r.x + r.w, v.o.box.x + v.o.box.w) }].filter(Boolean);
  return [dx, dy];
}

/** From a box to the closest one on each side, or to the edge of the block it is in. at: where the line runs. */
export function gapsTo(a, others, block) {
  const out = [];
  for (const [side, p, l, q, m, sign] of [["left", "x", "w", "y", "h", -1], ["right", "x", "w", "y", "h", 1], ["top", "y", "h", "x", "w", -1], ["bottom", "y", "h", "x", "w", 1]]) {
    const edge = sign < 0 ? a[p] : a[p] + a[l];
    let best = null;
    for (const o of others) {
      const from = Math.max(a[q], o[q]), to = Math.min(a[q] + a[m], o[q] + o[m]), px = sign < 0 ? edge - o[p] - o[l] : o[p] - edge;
      if (to - from > 1 && px >= -1 && (!best || px < best.px)) best = { side, px: Math.max(0, px), at: (from + to) / 2, to: o };
    }
    const rest = block && (sign < 0 ? edge - block[p] : block[p] + block[l] - edge);
    if (!best && rest > 0) best = { side, px: rest, at: a[q] + a[m] / 2, to: block };
    if (best && best.px >= 1) out.push({ ...best, edge });
  }
  return out;
}
let near = [], nearAt = 0, nearOf = null;
/** Distances around the selected element, while it is dragged and after it was put somewhere. */
export function distances() {
  const el = sel.el;
  if (!on || !el?.isConnected || !(moving || crew(el).some(isChanged))) return [];
  if (!moving && nearOf === el && performance.now() - nearAt < 200) return near;
  nearOf = el; nearAt = performance.now();
  const along = crew(el), up = landing(el, along), kids = up ? [...up.children].filter((n) => !along.some((m) => m.contains(n) || n.contains(m)) && style(n).display !== "none" && style(n).position !== "absolute") : [];
  return (near = gapsTo(boxAround(along), kids.map(boxOf).filter((r) => r.w && r.h), up && boxOf(up)));
}

/** How a block lays out what is in it, in a few words. */
function layoutOf(el) {
  const s = style(el), out = [];
  if (/flex/.test(s.display)) out.push(`flex ${s.flexDirection}`, `align ${s.alignItems}`, `justify ${s.justifyContent}`);
  else if (/grid/.test(s.display)) out.push(`grid ${s.gridTemplateColumns.split(" ").length} columns`);
  else out.push(s.display);
  if (/flex|grid/.test(s.display) && s.gap !== "normal") out.push(`gap ${s.gap}`);
  if (s.padding !== "0px") out.push(`padding ${s.padding}`);
  const position = PLACED.exec(editOf(el)?.base || "")?.[1] || s.position; // its own, not that of the preview
  if (position !== "static") out.push(position);
  return out.join(", ");
}
const nth = (el) => { const list = same(el.dataset.tw, el.ownerDocument); return list.length > 1 ? list.indexOf(el) + 1 : undefined; };
const refer = (el) => el && { name: nameOf(el).name, source: el.dataset.tw.split("#")[0], ...(nth(el) ? { instance: nth(el) } : {}), layout: layoutOf(el), box: whole(boxOf(el)) };
const targetsOf = (e) => pages.filter((p) => p.ready && (e.screen === "both" || e.screen === p.mode)).map((p) => { const l = same(e.tw, p.doc); return l[e.index] || l[0]; }).filter(Boolean);

/** What a move means on the page, measured at the moment it is sent, so that other changes made since are in it. */
export function measure(e) {
  const el = targetsOf(e)[0];
  if (!el || (e.page && e.page !== state.place.page)) return { missing: `Not measured: ${e.page || "its page"} was not open when this was sent. Only the distance is known.` };
  const now = boxOf(el), was = { ...now }, sized = editOf(el, "size");
  if (sized) [was.w, was.h] = pair(sized.from);
  for (let n = el; n; n = n.parentElement?.closest("[data-tw]")) { const o = offset(n); was.x -= o.x; was.y -= o.y; } // a group that was moved took it along
  return { was: whole(was), now: whole(now), parent: refer(el.parentElement?.closest("[data-tw]")), into: refer(landing(el)) };
}

const movedOn = (p, edits) => edits.filter((e) => /^(move|size)$/.test(e.kind) && (!e.page || e.page === state.place.page) && (e.screen === p.mode || e.screen === "both")).flatMap((e) => { const l = same(e.tw, p.doc); return e.scope === "one" ? [l[e.index]] : l; }).filter(Boolean);
/** What was dragged on a page, and the smallest element with all of it in it, before and after. */
export function region(p, edits) {
  const els = p.ready ? movedOn(p, edits) : [];
  if (!els.length) return null;
  const spots = els.flatMap((el) => [el.parentElement, landing(el)]).filter(Boolean);
  let top = spots[0];
  while (top && !(top.dataset.tw && spots.every((n) => top.contains(n)))) top = top.parentElement;
  return { els, top: top || p.doc.body };
}

/** A map of the smallest part of the page with all moves in it: one line for each element, with its place as it is on the canvas. The other screen comes along as it is, because it has to stay that way. */
export function mapOf(edits) {
  const maps = [], drawn = pages.map((p) => [p, region(p, edits)]), first = drawn.find(([, at]) => at)?.[1];
  if (!first) return maps;
  for (const [p, own] of drawn) {
    const top = own?.top || (p.ready && first.top.dataset.tw ? twin(first.top, p) : null);
    if (!top) continue;
    const lines = [];
    let left = 0;
    const walk = (el, depth) => {
      if (el.dataset.tw && !el.parentElement?.closest("svg")) {
        const r = whole(boxOf(el));
        if (style(el).display === "none" || (!r.w && !r.h)) return;
        if (lines.length >= MOST) { left++; return; }
        const words = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(" ").trim().replace(/\s+/g, " ").slice(0, 40);
        lines.push(`${"  ".repeat(depth)}${nameOf(el).name} ${el.dataset.tw.split("#")[0]}${nth(el) ? ` no. ${nth(el)}` : ""} [${r.x},${r.y} ${r.w}x${r.h}]${holds(el) ? ` ${layoutOf(el)}` : ""}${words ? ` "${words}"` : ""}${isMoved(el) ? " MOVED" : ""}${isSized(el) ? " RESIZED" : ""}`);
        depth++;
      }
      for (const n of el.children) walk(n, depth);
    };
    walk(top, 0);
    if (left) lines.push(`cut here, ${left} more elements are not listed`);
    maps.push({ screen: p.mode, width: SIZES[p.mode], moved: !!own, map: lines.join("\n") });
  }
  return maps;
}
