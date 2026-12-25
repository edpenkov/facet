import { h } from "../ui.js";
import { frame } from "../frame.js";
import { sel, selectEl, toggleEl, same } from "../target.js";
import { overlay } from "../overlay.js";
import { nameOf } from "../names.js";
import * as picks from "../picks.js";

const closed = new Set();
const kids = (el) => [...el.children].filter((c) => c.tagName !== "NOSCRIPT").flatMap((c) => (c.dataset?.tw ? [c] : kids(c)));
const snippet = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim().slice(0, 40);

export function layersPanel(mode) {
  if (mode === "components") return components();
  const list = h("div", { class: "layers", role: "tree" });
  const add = (el, depth) => {
    const me = nameOf(el), sub = kids(el), shut = closed.has(el);
    const b = h("button", { type: "button", role: "treeitem", class: me.comp ? "comp" : "", title: `${el.tagName.toLowerCase()}, ${el.dataset.tw.split(":").slice(0, 2).join(", line ")}`, "aria-selected": String(el === sel.el), style: { paddingLeft: `${10 + depth * 14}px` }, draggable: "true", ondragstart: (e) => picks.dragRefs(e, [picks.refOf(el)]), ondragend: picks.dragEnd, onclick: (e) => { if (picks.LIST && e.shiftKey) return picks.toggle(el); toggleEl(el); if (sel.el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, onpointerenter: () => overlay.hover(el), onpointerleave: () => overlay.hover(null) },
      h("span", { class: "tw", onclick: (e) => { e.stopPropagation(); shut ? closed.delete(el) : closed.add(el); document.dispatchEvent(new Event("tweak:layers")); } }, sub.length ? (shut ? "+" : "-") : ""), h("span", {}, me.name), snippet(el) && h("em", {}, snippet(el)));
    list.append(b);
    if (!shut) sub.forEach((k) => add(k, depth + 1));
  };
  if (frame.doc?.body) kids(frame.doc.body).forEach((k) => add(k, 0));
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
    [...found].map(([name, el]) => h("div", { class: "compitem" }, h("button", { type: "button", onclick: () => { selectEl(el); el.scrollIntoView({ block: "center", behavior: "smooth" }); } }, h("b", {}, name), h("span", {}, `${same(el.dataset.tw).length} here`)), !onDs && h("button", { type: "button", class: "ghost", onclick: () => go(`/design-system?c=${name}`) }, "Isolate"))),
    h("button", { type: "button", class: "ghost wide", onclick: () => go(onDs ? "/" : "/design-system") }, onDs ? "Back to the site" : "Open design system"));
}
