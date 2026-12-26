// What a block hides: spacing and colours set on elements inside it.
import { h, icon, numberField } from "./ui.js";
import { iconOf } from "./icons.js";
import * as state from "./state.js";
import { frame } from "./frame.js";
import { sel, selectEl, onSelect, setStyle, px } from "./target.js";
import { nameOf } from "./names.js";
import { overlay } from "./overlay.js";
import { spaceOf } from "./link.js";
import { toHex, colorField } from "./color.js";

const NEAR = 3, SHOWN = 5, LIMIT = 300; // levels shown at once, rows shown at once, elements looked at
const SIDES = ["top", "right", "bottom", "left"];
const css = (el) => frame.win.getComputedStyle(el);
const num = (v) => Math.round(parseFloat(v) * 10) / 10 || 0;

/** Visible descendants that come from the code, with their depth and nearest such parent. */
function walk(root) {
  const out = [];
  const go = (node, depth, up) => {
    for (const c of node.children) {
      if (out.length >= LIMIT) return;
      if (c.namespaceURI.endsWith("svg")) continue;
      const own = c.dataset?.tw && c.getClientRects().length;
      if (own) out.push({ el: c, depth, up });
      go(c, own ? depth + 1 : depth, own ? c : up);
    }
  };
  go(root, 1, root);
  return out;
}

/** Outer spacing that is really set. Equal side margins that only centre the block do not count. */
export function margins(el) {
  const s = css(el), v = Object.fromEntries(SIDES.map((k) => [k, num(s.getPropertyValue(`margin-${k}`))]));
  if (s.display === "inline") v.top = v.bottom = 0;
  if (v.left > 0 && Math.abs(v.left - v.right) < 1 && el.parentElement) {
    const p = css(el.parentElement), room = el.parentElement.clientWidth - num(p.paddingLeft) - num(p.paddingRight);
    if (Math.abs(room - el.offsetWidth - v.left - v.right) < 2) v.left = v.right = 0;
  }
  return v;
}
// A value dragged down to 0 stays in reach until it is applied.
const edited = (el, prop) => state.all().some((e) => e.kind === "style" && e.tw === el.dataset.tw && e.prop === prop);

/** One field per value: sides that share it are edited together. */
function fields(el, box, v) {
  const on = SIDES.filter((s) => v[s] || edited(el, `${box}-${s}`)), has = (...k) => k.every((s) => on.includes(s) && v[s] === v[k[0]]);
  const sets = has(...SIDES) ? [SIDES] : [["top", "bottom"], ["left", "right"]].flatMap((p) => (has(...p) ? [p] : p.filter((s) => on.includes(s)).map((s) => [s])));
  const name = box === "margin" ? "Margin" : "Padding";
  return sets.map((sides) => ({ box, sides, label: sides.length === 4 ? name : `${name} ${sides.length === 2 ? (sides[0] === "top" ? "Y" : "X") : sides[0]}`, short: sides.length === 4 ? "All" : sides.length === 2 ? (sides[0] === "top" ? "Y" : "X") : sides[0][0].toUpperCase() }));
}

const find = {
  spacing: () => walk(sel.el).flatMap((x) => {
    const s = css(x.el), pad = Object.fromEntries(SIDES.map((k) => [k, num(s.getPropertyValue(`padding-${k}`))])), m = margins(x.el);
    const list = [...fields(x.el, "margin", m), ...fields(x.el, "padding", pad)];
    return list.length ? [{ ...x, fields: list, key: list.map((f) => f.label + (f.box === "margin" ? m : pad)[f.sides[0]]).join() }] : [];
  }),
  // A colour is listed once, where it changes, and not again for everything that inherits it.
  color: () => walk(sel.el).filter((x) => x.el.textContent.trim() && (css(x.el).color !== css(x.up).color || edited(x.el, "color"))).map((x) => ({ ...x, hex: toHex(css(x.el).color).hex })),
  "background-color": () => walk(sel.el).map((x) => ({ ...x, c: toHex(css(x.el).backgroundColor) })).filter((x) => edited(x.el, "background-color") || (x.c.alpha > 0 && css(x.el).backgroundColor !== css(x.up).backgroundColor)).map((x) => ({ ...x, hex: x.c.hex })),
};

let open = new Set();
const folded = new Set();
onSelect(() => { open = new Set(); });

const spaceField = (el, f) => spaceOf(numberField({ label: f.short, title: `${nameOf(el).name}: ${f.label.toLowerCase()}`, min: f.box === "padding" ? 0 : -999, range: [0, 160], get: () => (el.isConnected ? px(`${f.box}-${f.sides[0]}`, el) : null), set: (v) => setStyle(Object.fromEntries(f.sides.map((s) => [`${f.box}-${s}`, `${v}px`])), {}, el) }), () => el, f.sides.map((s) => `${f.box}-${s}`));

/** List for the right panel. kind is "spacing" or a colour property. */
export function insideList(kind) {
  const el = h("div", { class: "inside" });
  let shown = "";
  el.sync = () => {
    if (!sel.el?.isConnected) return;
    // Never rebuild under the user's hand: the field would lose the pointer or the cursor.
    if (shown && (state.isHeld() || el.querySelector("input:focus"))) return;
    const rows = new Map();
    for (const x of find[kind]()) {
      const k = `${x.el.dataset.tw}|${x.key || x.hex}`;
      rows.has(k) ? rows.get(k).count++ : rows.set(k, { ...x, count: 1 });
    }
    const all = [...rows.values()], near = all.filter((x) => x.depth <= NEAR).slice(0, SHOWN), list = open.has(kind) ? all : near;
    const sig = JSON.stringify([open.has(kind), all.map((x) => [x.el.dataset.tw, x.fields?.map((f) => f.label), x.count, x.depth])]);
    if (sig === shown && el.isConnected && list.every((x, i) => el.querySelector(".inbody")?.children[i]?.target?.isConnected)) return;
    shown = sig;
    el.hidden = !all.length;
    const rest = all.length - near.length;
    const shut = folded.has(kind), head = h("button", { type: "button", class: "inhead", "aria-expanded": String(!shut), onclick: () => { const on = !folded.has(kind); on ? folded.add(kind) : folded.delete(kind); el.classList.toggle("shut", on); head.setAttribute("aria-expanded", String(!on)); } }, h("span", {}, kind === "spacing" ? "Spacing inside" : kind === "color" ? "Text colours inside" : "Fills inside"), h("small", {}, String(all.length).padStart(2, "0")), icon("M5 6.5 8 9.5 11 6.5"));
    el.classList.toggle("shut", shut);
    const body = h("div", { class: "inbody" }, ...list.map((x) => {
      const me = nameOf(x.el), b = h("button", { type: "button", class: `inrow${me.comp ? " comp" : ""}`, title: `Select this element, ${x.depth} deep inside`, style: { paddingLeft: `${4 + (x.depth - 1) * 8}px` }, onclick: () => { overlay.hover(null); selectEl(x.el); }, onpointerenter: () => overlay.hover(x.el), onpointerleave: () => overlay.hover(null) },
        iconOf(x.el, me.comp), h("b", {}, me.name), x.count > 1 && h("small", {}, `×${x.count}`));
      const group = (box, name) => { const own = x.fields.filter((f) => f.box === box); return own.length > 0 && h("div", { class: "infields" }, h("span", {}, name), h("div", {}, own.map((f) => spaceField(x.el, f)))); };
      const row = h("div", { class: x.fields ? "inspace" : "incolor" }, b, ...(x.fields ? [group("margin", "Margin"), group("padding", "Padding")] : [colorField({ title: `${me.name} ${kind === "color" ? "text" : "fill"}`, get: () => (x.el.isConnected ? css(x.el).getPropertyValue(kind) : ""), set: (v) => setStyle({ [kind]: v }, {}, x.el), prop: kind, of: () => x.el })]));
      row.target = x.el;
      return row;
    }), ...(rest > 0 ? [h("button", { type: "button", class: "quiet", onclick: () => { open.has(kind) ? open.delete(kind) : open.add(kind); el.sync(); } }, open.has(kind) ? "Show less" : `Show ${rest} more`)] : []));
    el.replaceChildren(head, h("div", { class: "foldbox" }, body));
  };
  el.sync();
  return el;
}

/** Margins of nearby inner elements, to draw on the page. */
export const innerMargins = () => (sel.el?.isConnected ? walk(sel.el) : []).filter((x) => x.depth <= NEAR).flatMap(({ el }) => { const m = margins(el); return SIDES.filter((s) => m[s] > 0 || edited(el, `margin-${s}`)).map((side) => ({ el, side })); }).slice(0, 16);
