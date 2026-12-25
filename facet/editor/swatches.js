// The site's own colours: which of its CSS variables are colours, and which one an element really uses.
import { site } from "../generated/site.js";
import * as state from "./state.js";
import { frame } from "./frame.js";
import { same } from "./target.js";

const LEAD = [...new Set([site.color, "color"].filter(Boolean))], KEEP = 1000; // ms a look through the rules stays good
const css = (el) => frame.win.getComputedStyle(el);
const SIDES = ["top", "right", "bottom", "left"];
// A shorthand with a variable in it hides its longhands, so look at both.
const FROM = { color: ["color"], "background-color": ["background-color", "background"], "border-color": ["border-color", "border", ...SIDES.flatMap((s) => [`border-${s}-color`, `border-${s}`])] };

let sheets = [], names = [], rules = {}, found = new WeakMap(), at = 0;
/** One look through the stylesheets: names of variables, and rules that set a colour. */
function read() {
  const now = [...frame.doc.styleSheets].filter((s) => !/^facet-/.test(s.ownerNode?.id || ""));
  if (performance.now() - at > KEEP) { found = new WeakMap(); at = performance.now(); }
  const size = (s) => { try { return s.cssRules.length; } catch { return 0; } };
  if (now.length === sheets.length && now.every((s, i) => s === sheets[i].s && size(s) === sheets[i].n)) return;
  sheets = now.map((s) => ({ s, n: size(s) })); found = new WeakMap();
  const all = new Set(); rules = Object.fromEntries(Object.keys(FROM).map((k) => [k, []]));
  const walk = (list, media, nested) => { for (const r of list) {
    if (r.style) {
      for (const p of r.style) if (p.startsWith("--") && !/^--(tw|facet)-/.test(p)) all.add(p);
      if (r.selectorText && !nested) for (const [prop, from] of Object.entries(FROM)) { const v = from.map((p) => r.style.getPropertyValue(p)).filter(Boolean).join(" "); if (v) rules[prop].push({ q: r.selectorText, v, media }); }
    }
    if (r.cssRules) walk(r.cssRules, r.media ? [...media, r.media.mediaText] : media, nested || !!r.selectorText);
  } };
  for (const s of now) { try { walk(s.cssRules, [], false); } catch {} }
  names = [...all];
}
const isColour = (v) => !!v && !/^(currentcolor|transparent)$/i.test(v) && CSS.supports("color", v);
/** Colours that work on this element, as { name, value }. */
export function colours(el) {
  read();
  const s = css(el);
  return names.map((name) => ({ name, value: s.getPropertyValue(name).trim() })).filter((x) => isColour(x.value));
}

/** What the code, or an edit on top of it, says about this property of this very element. */
function said(el, prop) {
  const tw = el.dataset?.tw;
  const mine = tw ? state.all().filter((e) => e.kind === "style" && e.prop === prop && e.tw === tw && (e.screen === "both" || e.screen === frame.mode) && (e.scope === "all" || same(tw)[e.index] === el)) : [];
  if (mine.length) return [(mine.find((e) => e.scope === "one") || mine.find((e) => e.screen !== "both") || mine[0]).to];
  let memo = found.get(el);
  if (!memo) found.set(el, memo = {});
  return memo[prop] ||= [...rules[prop].filter((r) => { try { return el.matches(r.q) && r.media.every((m) => frame.win.matchMedia(m).matches); } catch { return false; } }).map((r) => r.v), ...FROM[prop].map((p) => el.style?.getPropertyValue(p)).filter(Boolean)];
}
/** Name of the variable behind a colour, or null when it is a plain value. now is the colour as the browser computed it. */
export function linkOf(el, prop, now, toHex) {
  if (!FROM[prop] || !el?.isConnected) return null;
  read();
  const want = toHex(now);
  if (!want.alpha) return null;
  const near = (v) => { const a = toHex(v).hex; return [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(want.hex.slice(i, i + 2), 16)) < 4); };
  // Text colour comes from the nearest parent that sets one.
  for (let n = el; n; n = prop === "color" ? n.parentElement : null) {
    const list = said(n, prop);
    if (!list.length) continue;
    const s = css(n);
    for (const v of list.toReversed()) for (const [, name] of [...v.matchAll(/var\(\s*(--[\w-]+)/g)].toReversed()) { const c = s.getPropertyValue(name).trim(); if (isColour(c) && near(c)) return name; }
    return null;
  }
  return null;
}
/** The variable itself, or a see-through version of it. */
export const mix = (name, a) => (a >= 0.998 ? `var(${name})` : `color-mix(in srgb, var(${name}) ${Math.round(a * 100)}%, transparent)`);

export const labelOf = (name) => { const words = name.slice(2), lead = LEAD.find((p) => words.startsWith(`${p}-`)); return (lead ? words.slice(lead.length + 1) : words).replace(/-/g, " "); };
/** Names as a tree: ink-soft goes under ink, home-ink under home. A step that leads to one place only is joined with it. */
export function tree(list, first = site.color) {
  const top = { kids: new Map() };
  for (const name of list) {
    const parts = name.slice(2).split("-").filter(Boolean);
    if (parts[0] === "color" && parts.length > 1) parts.shift();
    let n = top, path = "";
    for (const p of parts) { path += `-${p}`; if (!n.kids.has(p)) n.kids.set(p, { label: p, path, name: null, kids: new Map() }); n = n.kids.get(p); }
    n.name = name;
  }
  const tidy = (n) => { const kids = [...n.kids.values()].map(tidy); if (!n.name && kids.length === 1) return { ...kids[0], label: `${n.label} ${kids[0].label}` }; return { label: n.label, path: n.path, name: n.name, kids }; };
  const out = [...top.kids.values()].map(tidy), rank = (n) => (n.name ? 1 : n.path === `-${first}` ? 0 : 2);
  return out.sort((a, b) => rank(a) - rank(b));
}
