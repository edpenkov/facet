import { h, icon } from "../ui.js";
import { engines } from "../engines/index.js";
import { iconOf } from "../icons.js";
import { play } from "../sound.js";
import { frame } from "../frame.js";
import { sel, selectEl, toggleEl, same, isShown, toggleShown } from "../target.js";
import { overlay } from "../overlay.js";
import { nameOf } from "../names.js";
import * as state from "../state.js";
import * as picks from "../picks.js";
import { peekOn, hidePeek } from "../peek.js";

const closed = new Set();
const kids = (el) => [...el.children].filter((c) => c.tagName !== "NOSCRIPT").flatMap((c) => (c.dataset?.tw ? [c] : kids(c)));
const snippet = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim().slice(0, 40);

/** A folded parent would hide what was just selected on the page. */
function reveal(el) { for (let p = el?.parentElement; p; p = p.parentElement) closed.delete(p); }
let seen = null;

const VIEW = "facet:layers";
let view = "all";
try { if (localStorage.getItem(VIEW) === "current") view = "current"; } catch {}
/** all: the whole page. current: the parents of the selected element, and everything inside it. */
export const layerView = () => view;
export function setLayerView(v) { view = v; try { localStorage.setItem(VIEW, v); } catch {} }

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
  const list = matchMedia("(prefers-reduced-motion: reduce)").matches ? [] : [...box.querySelectorAll(".lrow")].filter(mine);
  const done = () => { node.runs = null; box.classList.remove("moving"); node.classList.toggle("shut", shut); node.classList.remove("folding"); };
  if (!list.length) return done();
  box.classList.add("moving");
  const gap = Math.min(16, 170 / list.length), flat = { height: "0px", marginBottom: "0px", opacity: 0 };
  const runs = node.runs = list.flatMap((r, i) => {
    const time = { duration: 190, delay: (shut ? list.length - 1 - i : i) * gap, easing: "cubic-bezier(.3,0,.15,1)", fill: "both" }, now = { height: `${r.offsetHeight}px`, marginBottom: getComputedStyle(r).marginBottom, opacity: 1 };
    return [r.animate(shut ? [now, flat] : [flat, now], time), r.nextElementSibling.animate(shut ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], time)];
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
export function layersPanel(mode) {
  if (mode === "components") { lines = new Map(); return components(); }
  if (sel.el !== seen) { seen = sel.el; reveal(sel.el); }
  const rows = new Map(), only = view === "current", list = h("div", { class: `layers${only ? " only" : ""}`, role: "tree" });
  if (only && !sel.el?.isConnected) { lines = rows; return h("p", { class: "empty" }, "Select something on the page to see its layers."); }
  /** depth: -1 is the head of a group, its children start at 0. */
  let up = null; // Current: how many parents stand above, so that every level moves right
  const add = ({ el, sub, wrap }, depth, into) => {
    const me = nameOf(el), peek = peekOn(el), words = snippet(el), deep = up === null ? Math.min(Math.max(depth, 0), DEEP) : Math.min(depth + 1 + up, DEEP + 4), opens = sub.length > 0 && !wrap;
    const fold = (e) => { e.stopPropagation(); const shut = !closed.has(el); shut ? closed.add(el) : closed.delete(el); b.setAttribute("aria-expanded", String(!shut)); play(shut ? "close" : "open"); squeeze(node, shut); };
    const kind = h("span", { class: "kind" }, iconOf(el, me.comp), opens && h("span", { class: "tw", onclick: fold }, icon("M5 6.5 8 9.5 11 6.5")));
    const motion = h("i", { class: "mark" }), dot = h("i", { class: "edited" });
    const b = h("button", { type: "button", role: "treeitem", "aria-level": String(depth + 2 + (up || 0)), "aria-label": `${me.name} ${words}`.trim(), class: `lrow${me.comp ? " comp" : ""}`, title: `${el.tagName.toLowerCase()}, ${el.dataset.tw.split(":").slice(0, 2).join(", line ")}`, "aria-selected": String(el === sel.el), style: { paddingLeft: `${7 + deep * STEP}px` }, draggable: "true", ondragstart: (e) => { hidePeek(); picks.dragRefs(e, [picks.refOf(el)]); }, ondragend: picks.dragEnd, onclick: (e) => { if (picks.LIST && e.shiftKey) return picks.toggle(el); toggleEl(el); if (sel.el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, onpointerenter: (e) => { overlay.hover(el); peek.onpointerenter(e); }, onpointerleave: () => { overlay.hover(null); peek.onpointerleave(); } },
      kind, h("span", { class: "lname" }, me.name), h("em", {}, words), motion, dot);
    if (opens) b.setAttribute("aria-expanded", String(!closed.has(el)));
    const eye = h("button", { type: "button", class: "eye", onclick: () => { play("on"); toggleShown(el); } }, h("i"));
    b.marks = { motion, eye, dot };
    const node = h("div", { class: ["node", depth < 0 && "group", depth < 0 && opens && "titled", opens && closed.has(el) && "shut", el === sel.el && "chosen", wrap && "wrap"].filter(Boolean).join(" ") }, b, eye);
    b.node = node;
    rows.set(el, b); into.append(node);
    if (!opens) return;
    const inner = h("div", { role: "group" });
    node.append(h("div", { class: "foldbox" }, inner));
    sub.forEach((k) => add(k, depth + 1, inner));
  };
  if (only) {
    const path = [];
    for (let p = sel.el.parentElement?.closest("[data-tw]"); p; p = p.parentElement?.closest("[data-tw]")) path.unshift(p);
    path.forEach((el, i) => { up = i; add({ el, sub: [], wrap: true }, -1, list); });
    up = path.length;
    add(tree(sel.el), -1, list);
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
  lines = rows;
  if (pointed) { const el = pointed; pointed = null; if (el.isConnected) pointAt(el); }
  // Looking for motion reads the styles of every element, so the list appears first.
  setTimeout(() => { if (list.isConnected) for (const t of engines.flatMap((e) => e.tracks([...rows.keys()].filter((el) => el.isConnected)))) { const m = rows.get(t.el)?.marks.motion; if (m) { m.classList.add("motion"); m.title = "Has motion"; } } }, 60);
  return list;
}

function components() {
  const found = new Map();
  frame.doc?.querySelectorAll("[data-twc]").forEach((el) => {
    const n = el.dataset.twc, up = el.parentElement?.closest("[data-twc]")?.dataset.twc;
    if (n !== "Page" && up !== n && !found.has(n)) found.set(n, el);
  });
  const go = (href) => { frame.win.location.href = href; };
  const onDs = frame.win?.location.pathname.replace(/\/$/, "") === "/design-system";
  return h("div", { class: "complist" },
    [...found].map(([name, el]) => h("div", { class: "compitem", ...peekOn(el) }, h("button", { type: "button", onclick: () => { selectEl(el); el.scrollIntoView({ block: "center", behavior: "smooth" }); } }, h("b", {}, name), h("span", {}, `${String(same(el.dataset.tw).length).padStart(2, "0")} here`)), !onDs && h("button", { type: "button", class: "ghost", onclick: () => go(`/design-system?c=${name}`) }, "Isolate"))),
    h("button", { type: "button", class: "ghost wide", onclick: () => go(onDs ? "/" : "/design-system") }, onDs ? "Back to the site" : "Open design system"));
}
