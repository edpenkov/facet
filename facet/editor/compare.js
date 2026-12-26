// After Apply from the canvas: did everything land where it was put? The picture is kept when it is sent, and compared with the page that Claude built.
import { pages, SIZES } from "./frame.js";
import { place } from "./state.js";
import { twin } from "./target.js";
import { boxOf, region, whole, isSized } from "./canvas.js";

const KEY = "facet:check", MOST = 200;
export const FINE = 4; // px that do not count
let kept = null, shown = false, found = [];
try { kept = JSON.parse(sessionStorage.getItem(KEY)); } catch {}

const squeeze = (s) => (s || "").trim().replace(/\s+/g, " ").slice(0, 160);
/** The code around an element changes, so it is known by what it says or shows. */
const idOf = (el) => { const words = squeeze(el.textContent), src = el.getAttribute("src") || ""; return { tag: el.tagName, id: words || src || (el.getAttribute("class") || "") }; };

/** The picture as it is on the canvas, for both pages: on the one without moves nothing should change, unless it was asked for there too. */
export function picture(edits) {
  const drawn = pages.map((p) => ({ p, at: region(p, edits) })), from = drawn.find((d) => d.at);
  if (!from) return null;
  return { page: place.page, screens: drawn.map(({ p, at }) => {
    const top = at?.top || (p.ready && !edits.some((e) => e.aim) && twin(from.at.top, p)), items = [];
    const walk = (el, up) => {
      if (items.length >= MOST) return;
      let next = up;
      if (el.dataset.tw) {
        const box = whole(boxOf(el)), mine = !!at?.els.includes(el), { tag, id } = idOf(el);
        if (box.w && box.h && id) { next = items.length; items.push({ tag, id, box, up, ...(mine && { mine }), ...(isSized(el) && { sized: true }) }); }
      }
      if (el.tagName.toLowerCase() !== "svg") for (const n of el.children) walk(n, next);
    };
    if (top) walk(top, -1);
    return { mode: p.mode, width: SIZES[p.mode], items };
  }) };
}
export function keepPicture(p) { kept = p; found = []; shown = !!p; try { if (p) sessionStorage.setItem(KEY, JSON.stringify(p)); else sessionStorage.removeItem(KEY); } catch {} }

/** The way from one box to another: by the edge or the middle that moved least, so that a longer text at the right edge does not count. */
export function way(a, b) {
  const least = (p, l, q, m) => [q - p, q + m / 2 - p - l / 2, q + m - p - l].reduce((x, y) => (Math.abs(y) < Math.abs(x) ? y : x));
  return { x: Math.round(least(a.x, a.w, b.x, b.w)), y: Math.round(least(a.y, a.h, b.y, b.h)) };
}
export const far = (d) => Math.max(...[d.x, d.y, d.w || 0, d.h || 0].map(Math.abs));

/** Find the elements of the picture on the new page. Of several that say the same the closest one is taken. */
export function look() {
  found = [];
  if (!kept || kept.page !== place.page) return;
  for (const s of kept.screens) {
    const p = pages.find((x) => x.mode === s.mode);
    if (!p?.ready || SIZES[s.mode] !== s.width) continue;
    const all = [...p.doc.querySelectorAll("[data-tw]")].map((el) => ({ el, ...idOf(el) })), used = new Set();
    // What was dragged chooses first.
    for (const item of [...s.items].sort((a, b) => !!b.mine - !!a.mine)) {
      const free = all.filter((c) => c.id === item.id && !used.has(c.el)), alike = free.filter((c) => c.tag === item.tag);
      const el = (alike.length ? alike : item.mine ? free : []).map((c) => ({ el: c.el, d: far(way(item.box, boxOf(c.el, !!item.sized))) })).sort((a, b) => a.d - b.d)[0]?.el;
      if (el) used.add(el);
      if (el || item.mine) found.push({ ...item, at: s.items.indexOf(item), mode: s.mode, el });
    }
  }
}
/** What to show: all that was dragged, and the others that moved on their own, not together with their block. */
export function results() {
  const by = new Map(found.filter((f) => f.el?.isConnected).map((f) => { const now = boxOf(f.el, !!f.sized); return [`${f.mode}${f.at}`, { ...f, now, by: { ...way(f.box, now), ...(f.sized && { w: Math.round(now.w - f.box.w), h: Math.round(now.h - f.box.h) }) } }]; }));
  return found.map((f) => by.get(`${f.mode}${f.at}`) || (f.mine ? f : null)).filter((f) => {
    if (!f || f.mine) return f;
    const up = by.get(`${f.mode}${f.up}`), d = up && !up.mine ? { x: f.by.x - up.by.x, y: f.by.y - up.by.y } : f.by;
    return far(d) > FINE && !(up?.mine);
  });
}
export const has = () => found.some((f) => f.mine);
/** How many of the dragged elements are not where they were put. */
export const missed = () => results().filter((f) => f.mine && (!f.by || far(f.by) > FINE)).length;
export const isShown = () => shown && has();
export const show = (on) => { shown = on; };
