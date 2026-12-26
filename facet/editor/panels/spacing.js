import * as state from "../state.js";
import { edits, h, section, numberField, segmented } from "../ui.js";
import { sel, setStyle, px } from "../target.js";
import { spaceOf } from "../link.js";
import { insideList } from "../inside.js";

const SIDES = ["top", "right", "bottom", "left"];
let link = "axis"; // each | axis | all

const linked = (side) => (link === "all" ? SIDES : link === "axis" ? (/top|bottom/.test(side) ? ["top", "bottom"] : ["left", "right"]) : [side]);

/** Before correcting one saved side: unlink it unless its partners were changed to the same value. */
export function linkFor(e) {
  const [box, side] = e.prop.split("-");
  const twin = (s) => state.all().some((x) => x.tw === e.tw && x.screen === e.screen && x.scope === e.scope && x.index === e.index && x.prop === `${box}-${s}` && x.to === e.to);
  if (SIDES.includes(side) && !linked(side).every(twin)) link = "each";
}

export function spacingPanel() {
  const cell = (box, side) => {
    const f = numberField({ label: "", title: `${box} ${side}`, min: box === "padding" ? 0 : -999, get: () => px(`${box}-${side}`), set: (v) => setStyle(Object.fromEntries(linked(side).map((s) => [`${box}-${s}`, `${v}px`]))) });
    f.classList.add("cell", `c-${side}`);
    spaceOf(f, () => sel.el, [`${box}-${side}`], () => linked(side).map((s) => `${box}-${s}`));
    return edits(f, `${box}-${side}`);
  };
  return section("Spacing",
    h("div", { class: "box margin" }, h("i", {}, "Margin"), SIDES.map((s) => cell("margin", s)),
      h("div", { class: "box padding" }, h("i", {}, "Padding"), SIDES.map((s) => cell("padding", s)), h("div", { class: "core" }))),
    segmented({ label: "Linked sides", get: () => link, set: (v) => { link = v; document.dispatchEvent(new Event("facet:sync")); }, options: [{ value: "each", label: "Each side" }, { value: "axis", label: "Opposite" }, { value: "all", label: "All sides" }] }), insideList("spacing"));
}
