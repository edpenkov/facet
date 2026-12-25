// CSS transitions and @keyframes. Edits are ordinary style edits, so preview and history come for free.
import * as state from "../state.js";
import { frame } from "../frame.js";
import { makeEdit, same } from "../target.js";

const ms = (s) => (s.endsWith("ms") ? parseFloat(s) : parseFloat(s) * 1000) || 0;
const split = (s) => s.split(/,(?![^(]*\))/).map((x) => x.trim());
const at = (list, i) => list[i % list.length];

function read(el, type) {
  const cs = frame.win.getComputedStyle(el), g = (p) => split(cs.getPropertyValue(`${type}-${p}`));
  const names = g(type === "animation" ? "name" : "property");
  return { names, dur: g("duration"), delay: g("delay"), ease: g("timing-function"), count: type === "animation" ? g("iteration-count") : [] };
}

export const css = {
  id: "css",
  tracks(els) {
    const out = [];
    for (const el of els) {
      const base = { engine: "css", el, tw: el.dataset.tw };
      const a = read(el, "animation");
      a.names.forEach((name, i) => {
        if (name === "none") return;
        out.push({ ...base, id: `css|${el.dataset.tw}|a|${name}`, type: "animation", idx: [i], n: a.names.length, name, props: "keyframes", start: ms(at(a.delay, i)), duration: ms(at(a.dur, i)), ease: at(a.ease, i), loop: at(a.count, i) === "infinite" });
      });
      const t = read(el, "transition"), groups = new Map();
      t.names.forEach((name, i) => {
        const d = ms(at(t.dur, i));
        if (name === "none" || (!d && !state.all().some((e) => e.tw === el.dataset.tw && e.prop.startsWith("transition")))) return;
        const k = [at(t.dur, i), at(t.delay, i), at(t.ease, i)].join();
        if (!groups.has(k)) groups.set(k, { idx: [], names: [] });
        groups.get(k).idx.push(i); groups.get(k).names.push(name);
      });
      for (const g of groups.values()) {
        const i = g.idx[0], few = g.names.slice(0, 3).join(", ");
        out.push({ ...base, id: `css|${el.dataset.tw}|t|${g.idx.join("-")}`, type: "transition", idx: g.idx, n: t.names.length, name: "Hover transition", props: g.names.length > 3 ? `${few} +${g.names.length - 3}` : few, start: ms(at(t.delay, i)), duration: ms(at(t.dur, i)), ease: at(t.ease, i) });
      }
    }
    return out;
  },
  set(track, field, value) {
    const prop = `${track.type}-${{ start: "delay", duration: "duration", ease: "timing-function" }[field]}`;
    const now = split(frame.win.getComputedStyle(track.el).getPropertyValue(prop));
    const v = field === "ease" ? value : `${Math.round(value)}ms`;
    let list = Array.from({ length: track.n }, (_, i) => (track.idx.includes(i) ? v : at(now, i)));
    if (new Set(list).size === 1) list = [list[0]];
    state.put(makeEdit(track.el, prop, list.join(", "), undefined, { engine: "css", track: track.name }));
  },
  sync() {},
  prepare(tracks) {
    hoverRules();
    const live = [];
    const hovered = tracks.filter((t) => t.type === "transition").flatMap((t) => same(t.tw)), over = new Set(hovered);
    // A mouse over an element is over its parents too, and often it is the parent that has the :hover rule.
    for (const el of hovered) for (let p = el.parentElement; p && p !== frame.doc.body; p = p.parentElement) over.add(p);
    over.forEach((el) => el.removeAttribute("data-tw-hover"));
    over.forEach((el) => el.getAnimations().forEach((a) => "transitionProperty" in a && a.finish()));
    void frame.doc.body.offsetWidth;
    over.forEach((el) => el.setAttribute("data-tw-hover", ""));
    for (const t of tracks) for (const el of same(t.tw)) {
      if (t.type === "animation") { el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; }
      const found = el.getAnimations().filter((a) => (t.type === "animation" ? a.animationName === t.name : "transitionProperty" in a));
      found.forEach((a) => { a.pause(); live.push(a); });
      if (el === t.el) t.silent = !found.length; // no :hover rule, so code triggers it
    }
    for (const el of over) for (const a of el.getAnimations()) if ("transitionProperty" in a && !live.includes(a)) { a.pause(); live.push(a); }
    return {
      seek: (time) => live.forEach((a) => { try { a.currentTime = time; } catch {} }),
      release: () => {
        live.forEach((a) => { try { "transitionProperty" in a ? a.finish() : a.play(); } catch {} });
        over.forEach((el) => el.removeAttribute("data-tw-hover"));
      },
    };
  },
};

/** Copy every :hover rule to [data-tw-hover], so a hover can be played without a mouse. */
function hoverRules() {
  const doc = frame.doc, real = /(?<!\\):hover/g;
  const walk = (rules) => [...rules].map((r) => {
    if (r.selectorText) return real.test((real.lastIndex = 0, r.cssText)) ? r.cssText.replace(real, "[data-tw-hover]") : "";
    if (!r.cssRules || r.type === 7) return "";
    const inner = walk(r.cssRules);
    return inner && r.media ? `@media ${r.media.mediaText}{${inner}}` : inner;
  }).join("");
  let out = "";
  for (const s of doc.styleSheets) { if (s.ownerNode?.id?.startsWith("facet-")) continue; try { out += walk(s.cssRules); } catch {} }
  let tag = doc.getElementById("facet-hover");
  if (!tag) { tag = doc.createElement("style"); tag.id = "facet-hover"; doc.head.append(tag); }
  if (tag.textContent !== out) tag.textContent = out;
}
