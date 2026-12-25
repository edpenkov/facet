import { edits, h, part, section, row, numberField, segmented, icon } from "../ui.js";
import { sel, setStyle, styleOf, px } from "../target.js";
import * as state from "../state.js";
import { makeEdit } from "../target.js";

export const layoutKind = () => { const d = styleOf().display; return /flex/.test(d) ? `flex-${styleOf().flexDirection}` : /grid/.test(d) ? "grid" : "block"; };
const gap = (axis) => edits(numberField({ label: axis === "row" ? "Row gap" : axis === "column" ? "Col gap" : "Gap", min: 0, range: [0, 160], get: () => px(`${axis === "both" ? "column" : axis}-gap`), set: (v) => setStyle(axis === "both" ? { "row-gap": `${v}px`, "column-gap": `${v}px` } : { [`${axis}-gap`]: `${v}px` }) }), ...(axis === "both" ? ["row-gap", "column-gap"] : [`${axis}-gap`]));

function matrix() {
  const vals = ["flex-start", "center", "flex-end"];
  const norm = (v) => ({ normal: "flex-start", start: "flex-start", left: "flex-start", stretch: "flex-start", end: "flex-end" })[v] || v;
  const col = () => styleOf().flexDirection.startsWith("column");
  const dots = vals.flatMap((y) => vals.map((x) => h("button", { type: "button", "aria-label": `Align ${x.replace("flex-", "")}, ${y.replace("flex-", "")}`, onclick: () => setStyle(col() ? { "align-items": x, "justify-content": y } : { "justify-content": x, "align-items": y }) })));
  const el = h("div", { class: "matrix" }, dots);
  el.sync = () => { const s = styleOf(), a = norm(s.alignItems), j = norm(s.justifyContent); dots.forEach((d, i) => { const x = vals[i % 3], y = vals[(i / 3) | 0]; d.setAttribute("aria-pressed", String(col() ? a === x && j === y : j === x && a === y)); }); };
  el.sync();
  return edits(el, "align-items", "justify-content");
}

export function layoutPanel() {
  const kind = layoutKind(), body = [];
  if (kind === "block") {
    if (sel.el.querySelector(":scope > [data-tw]")) body.push(h("button", { type: "button", class: "ghost", onclick: () => setStyle({ display: "flex", "flex-direction": "column", "row-gap": "16px", "column-gap": "16px" }) }, "Turn into auto layout"));
  } else if (kind === "grid") {
    const cols = () => styleOf().gridTemplateColumns.split(" ").filter(Boolean).length;
    body.push(edits(numberField({ label: "Columns", get: cols, set: (v) => setStyle({ "grid-template-columns": `repeat(${v}, minmax(0, 1fr))` }), min: 1, max: 12, digits: 0 }), "grid-template-columns"), row(gap("column"), gap("row")));
  } else {
    body.push(
      edits(segmented({ label: "Direction", get: () => styleOf().flexDirection.replace("-reverse", ""), set: (v) => setStyle({ "flex-direction": v }), options: [{ value: "row", label: "Row", icon: icon("M2 8h11M10 5l3 3-3 3") }, { value: "column", label: "Column", icon: icon("M8 2v11M5 10l3 3 3-3") }] }), "flex-direction", "display"),
      h("div", { class: "align" }, matrix(), h("div", { class: "stack" }, gap("both"),
        segmented({ label: "Distribute", get: () => (styleOf().justifyContent === "space-between" ? "b" : "p"), set: (v) => setStyle({ "justify-content": v === "b" ? "space-between" : "flex-start" }), options: [{ value: "p", label: "Packed" }, { value: "b", label: "Spread" }] }))));
  }
  return section("Layout", ...body, part("Ask Claude"), note());
}

/** Structure changes are not CSS, so they go to the agent in words. */
let editing = null;
export const editNote = (e) => { editing = e; };
function note() {
  if (editing?.tw !== sel.tw) editing = null;
  const input = h("textarea", { rows: 3, placeholder: "Change the structure in words, e.g. move the time below the title" });
  input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(); } });
  const add = () => {
    const text = input.value.trim();
    if (!text) return;
    const e = makeEdit(sel.el, "note", text, "");
    const old = editing; editing = null; btn.textContent = "Add request";
    if (old) state.put({ ...old, to: text }); else state.put({ ...e, kind: "note", screen: sel.screen === "auto" ? "both" : sel.screen, key: `n|${e.tw}|${Date.now()}` });
    input.value = "";
  };
  const btn = h("button", { type: "button", class: "ghost", onclick: add }, editing ? "Update request" : "Add request");
  if (editing) input.value = editing.to;
  return edits(h("div", { class: "note" }, input, btn), "note");
}
