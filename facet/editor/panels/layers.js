import { h, icon } from "../ui.js";
import { engines } from "../engines/index.js";
import { iconOf } from "../icons.js";
import { play } from "../sound.js";
import { frame } from "../frame.js";
import { sel, selectEl, toggleEl, addEl, chosen, isMany, same, isShown, toggleShown } from "../target.js";
import { overlay } from "../overlay.js";
import { nameOf } from "../names.js";
import * as state from "../state.js";
import { nest } from "../../nest.mjs";
import { site } from "../../generated/site.js";
import * as picks from "../picks.js";
import { peekOn, hidePeek } from "../peek.js";

const closed = new Set();
const kids = (el) => [...el.children].filter((c) => c.tagName !== "NOSCRIPT").flatMap((c) => (c.dataset?.tw ? [c] : kids(c)));
const snippet = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim().slice(0, 40);

/** A folded parent would hide what was just selected on the page. */
function reveal(el) { for (let p = el?.parentElement; p; p = p.parentElement) closed.delete(p); }
let seen = null;

let lines = new Map(), pointed = null, lit = null;
/** Light the layer of the element under the pointer on the page, like a selected one. Inside a folded layer that is the folded one. */
export function pointAt(el) {
  if (el === pointed && lit?.isConnected) return;
  pointed = el;
  lit?.classList.remove("lit");
  let row = null;
  for (let n = el; n && !row; n = n.parentElement) if (lines.has(n) && !lines.get(n).closest(".foldbox")?.closest(".shut")) row = lines.get(n);
  // Only a folded parent stands in for a layer that is not in the list.
  lit = row && (row === lines.get(el) || row.node.classList.contains("shut")) ? row.node : null;
  lit?.classList.add("lit");
}

/** Rows fold one after another, each into its own line: from the bottom when closing, from the top when opening. */
function squeeze(node, shut) {
  node.runs?.forEach((a) => a.cancel());
  node.classList.toggle("folding", shut);
  if (!shut) node.classList.remove("shut");
  const box = node.querySelector(":scope > .foldbox"), mine = (r) => { for (let p = r.parentElement.parentElement; p !== box; p = p.parentElement) if (p.classList.contains("shut")) return false; return true; };
  const list = matchMedia("(prefers-reduced-motion: reduce)").matches ? [] : [...box.querySelectorAll(".lrow, .compitem")].filter(mine);
  const done = () => { node.runs = null; box.classList.remove("moving"); node.classList.toggle("shut", shut); node.classList.remove("folding"); };
  if (!list.length) return done();
  box.classList.add("moving");
  const gap = Math.min(16, 170 / list.length), flat = { height: "0px", marginBottom: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0 };
  const runs = node.runs = list.flatMap((r, i) => {
    const time = { duration: 190, delay: (shut ? list.length - 1 - i : i) * gap, easing: "cubic-bezier(.3,0,.15,1)", fill: "both" }, s = getComputedStyle(r), now = { height: `${r.offsetHeight}px`, marginBottom: s.marginBottom, paddingTop: s.paddingTop, paddingBottom: s.paddingBottom, opacity: 1 }, eye = r.nextElementSibling?.matches(".eye") && r.nextElementSibling;
    return [r.animate(shut ? [now, flat] : [flat, now], time), ...(eye ? [eye.animate(shut ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], time)] : [])];
  });
  Promise.all(runs.map((a) => a.finished)).then(() => { done(); runs.forEach((a) => a.cancel()); }, () => {});
}

/** Every element that has a change waiting: all copies, or the one it was made for. */
const edited = () => new Set(state.all().flatMap((e) => (e.scope === "one" ? [same(e.tw)[e.index]] : same(e.tw))));

const tree = (el) => { const sub = kids(el).map(tree); return { el, sub, n: 1 + sub.reduce((n, t) => n + t.n, 0) }; };
/** The parts of the page become separate groups. An element that only wraps most of them is a plain line above. */
const PART = /^(section|article|header|footer|nav|form)$/i;
const split = (list, all) => list.flatMap((t) => (t.sub.length && t.n > all / 2 && !PART.test(t.el.tagName) ? [{ ...t, wrap: true }, ...split(t.sub, all)] : [t]));

const STEP = 6, DEEP = 14; // deeper layers stop moving right, there is no room for them
const MANY = 10; // rows of a folder that are shown before the arrow
let opened = null; // the folder that was opened with it
/** what: "all" is the whole page, "path" the parents of the selected element and everything in its folder, "one" only the selected element, "many" all selected ones. Only the whole page folds. */
export function layersPanel(what) {
  const all = what === "all", only = !all, picked = chosen();
  if (all && sel.el !== seen) { seen = sel.el; reveal(sel.el); }
  const rows = new Map(), list = h("div", { class: `layers${only ? " only" : ""}${/one|many/.test(what) ? " one" : ""}`, role: "tree" });
  /** depth: -1 is the head of a group, its children start at 0. */
  let up = null; // Current: how many parents stand above, so that every level moves right
  const add = ({ el, sub, wrap }, depth, into) => {
    const me = nameOf(el), peek = peekOn(el), words = snippet(el), deep = up === null ? Math.min(Math.max(depth, 0), DEEP) : Math.min(depth + 1 + up, DEEP + 4), opens = sub.length > 0 && !wrap, folds = opens && all;
    const fold = (e) => { e.stopPropagation(); const shut = !closed.has(el); shut ? closed.add(el) : closed.delete(el); b.setAttribute("aria-expanded", String(!shut)); play(shut ? "close" : "open"); squeeze(node, shut); };
    const kind = h("span", { class: "kind" }, iconOf(el, me.comp), folds && h("span", { class: "tw", onclick: fold }, icon("M5 6.5 8 9.5 11 6.5")));
    const motion = h("i", { class: "mark" }), dot = h("i", { class: "edited" });
    const b = h("button", { type: "button", role: "treeitem", "aria-level": String(depth + 2 + (up || 0)), "aria-label": `${me.name} ${words}`.trim(), class: `lrow${me.comp ? " comp" : ""}`, "aria-selected": String(picked.includes(el)), style: { paddingLeft: `${7 + deep * STEP}px` }, draggable: "true", ondragstart: (e) => { hidePeek(); picks.dragRefs(e, (picked.includes(el) ? picked : [el]).map(picks.refOf)); }, ondragend: picks.dragEnd, onclick: (e) => { if (picks.LIST && e.shiftKey) return picks.toggle(el); if (e.shiftKey) return addEl(el); if (what === "many") return selectEl(el); if (all) toggleEl(el); else if (el !== sel.el) selectEl(el); if (sel.el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, onpointerenter: (e) => { overlay.hover(el); if (all || what === "path") peek.onpointerenter(e); }, onpointerleave: () => { overlay.hover(null); peek.onpointerleave(); } },
      kind, h("span", { class: "lname" }, me.name), h("em", {}, words), motion, dot);
    if (folds) b.setAttribute("aria-expanded", String(!closed.has(el)));
    const eye = h("button", { type: "button", class: "eye", onclick: () => { play("on"); toggleShown(el); } }, h("i"));
    b.marks = { motion, eye, dot };
    const node = h("div", { class: ["node", depth < 0 && "group", depth < 0 && opens && "titled", folds && closed.has(el) && "shut", picked.includes(el) && "chosen", wrap && "wrap"].filter(Boolean).join(" ") }, b, eye);
    b.node = node;
    rows.set(el, b); into.append(node);
    if (!opens) return;
    const inner = h("div", { role: "group" });
    node.append(h("div", { class: "foldbox" }, inner));
    sub.forEach((k) => add(k, depth + 1, inner));
  };
  if (what === "many") { up = 0; picked.forEach((el) => add({ el, sub: [], wrap: true }, -1, list)); }
  else if (what === "one") { up = 0; add({ el: sel.el, sub: [], wrap: true }, -1, list); }
  else if (only) {
    const path = [];
    for (let p = sel.el.parentElement?.closest("[data-tw]"); p; p = p.parentElement?.closest("[data-tw]")) path.unshift(p);
    // The nearest parent is the folder: it comes with all that is in it, so the neighbours can be seen and chosen.
    const folder = tree(path.pop() || sel.el);
    path.forEach((el, i) => { up = i; add({ el, sub: [], wrap: true }, -1, list); });
    up = path.length;
    add(folder, -1, list);
    if (folder.n - 1 > MANY && opened !== folder.el) {
      const node = rows.get(folder.el).node, more = h("button", { type: "button", class: "more", title: `Show all ${folder.n - 1}`, "aria-label": `Show all ${folder.n - 1}`, onclick: () => { opened = folder.el; node.classList.remove("long"); more.remove(); } }, icon("M4 6.5 8 10.5 12 6.5"));
      node.classList.add("long"); node.append(more);
    }
  } else if (frame.doc?.body) { const top = kids(frame.doc.body).map(tree); split(top, top.reduce((n, t) => n + t.n, 0)).forEach((t) => add(t, -1, list)); }
  list.sync = () => {
    const now = edited();
    for (const [el, b] of rows) {
      if (!el.isConnected) continue;
      const shown = isShown(el), { eye, dot } = b.marks;
      const own = now.has(el), within = !own && [...now].some((c) => c && c !== el && el.contains(c));
      dot.classList.toggle("own", own); dot.classList.toggle("within", within); dot.title = own ? "Has changes" : within ? "Changes inside" : "";
      b.node.classList.toggle("off", !shown);
      eye.title = shown ? "Hide" : "Show"; eye.setAttribute("aria-label", `Show ${nameOf(el).name}`); eye.setAttribute("aria-pressed", String(shown));
    }
  };
  list.sync();
  if (!all) return mark();
  lines = rows;
  if (pointed) { const el = pointed; pointed = null; if (el.isConnected) pointAt(el); }
  return mark();
  // Looking for motion reads the styles of every element, so the list appears first.
  function mark() { setTimeout(() => { if (list.isConnected) for (const t of engines.flatMap((e) => e.tracks([...rows.keys()].filter((el) => el.isConnected)))) { const m = rows.get(t.el)?.marks.motion; if (m) { m.classList.add("motion"); m.title = "Has motion"; } } }, 60); return list; }
}

/** design: whether the site has the page with its design system. */
export const has = { design: true };
/** From the sections of a design system. On other pages a component is in the same group as there. */
const groupOf = (el) => { const path = []; for (let n = el.closest("[data-twg]"); n; n = n.parentElement?.closest("[data-twg]")) path.unshift(n.dataset.twg); return path.join("/"); };
const unfolded = new Set(); // groups of components start folded
/** The components used on this page, one line each. A design system names its sections with data-twg, one inside another, and the list has the same groups. */
export function componentsPanel() {
  const found = new Map();
  frame.doc?.querySelectorAll("[data-twc]").forEach((el) => {
    const n = el.dataset.twc, up = el.parentElement?.closest("[data-twc]")?.dataset.twc;
    if (n !== "Page" && up !== n && !found.has(n)) found.set(n, { name: n, group: groupOf(el) || site.groups?.[n], el });
  });
  const go = (href) => { frame.win.location.href = href; };
  const onDs = frame.win?.location.pathname.replace(/\/$/, "") === "/design-system";
  const line = ({ name, short, el }) => h("div", { class: "compitem", ...peekOn(el) }, h("button", { type: "button", onclick: () => { selectEl(el); el.scrollIntoView({ block: "center", behavior: "smooth" }); } }, h("b", {}, short), h("span", {}, `${String(same(el.dataset.tw).length).padStart(2, "0")} here`)), has.design && !onDs && h("button", { type: "button", class: "ghost", onclick: () => go(`/design-system?c=${name}`) }, "Isolate"));
  const draw = (k) => {
    if (!k.kids) return line(k);
    const open = unfolded.has(k.path);
    const b = h("button", { type: "button", class: "lrow", "aria-expanded": String(open), onclick: () => { const shut = unfolded.has(k.path); shut ? unfolded.delete(k.path) : unfolded.add(k.path); b.setAttribute("aria-expanded", String(!shut)); play(shut ? "close" : "open"); squeeze(node, shut); } },
      h("span", { class: "kind" }, h("span", { class: "tw" }, icon("M5 6.5 8 9.5 11 6.5"))), h("span", { class: "lname" }, k.name), h("em", {}, String(k.n).padStart(2, "0")));
    const node = h("div", { class: `node group titled${open ? "" : " shut"}` }, b, h("div", { class: "foldbox" }, h("div", { role: "group" }, k.kids.map(draw))));
    return node;
  };
  let tops = nest([...found.values()]);
  if (tops.length === 1 && tops[0].kids) tops = tops[0].kids; // one group around everything says nothing
  return h("div", { class: "complist" }, tops.map(draw),
    has.design && h("button", { type: "button", class: "ghost wide", onclick: () => go(onDs ? "/" : "/design-system") }, onDs ? "Back to the site" : "Open design system"));
}
