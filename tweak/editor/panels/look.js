import { edits, h, section, row, numberField } from "../ui.js";
import { setStyle, styleOf, px } from "../target.js";
import { insideList } from "../inside.js";
import { toHex, tokens, colorField } from "../color.js";

function color(label, prop) {
  const chips = h("div", { class: "chips" }, tokens().map((t) => h("button", { type: "button", title: t.name.replace("--color-", ""), "aria-label": `${label}: ${t.name.replace("--color-", "")}`, style: { background: toHex(t.value).hex }, onclick: () => setStyle({ [prop]: `var(${t.name})` }) })));
  return h("div", { class: "color" }, edits(colorField({ label: h("span", {}, label), title: label, get: () => styleOf().getPropertyValue(prop), set: (v) => setStyle({ [prop]: v }) }), prop), chips);
}
export const lookPanel = () => section("Appearance", color("Text", "color"), insideList("color"), color("Fill", "background-color"), insideList("background-color"),
  row(edits(numberField({ label: "Radius", min: 0, get: () => Math.min(px("border-top-left-radius"), 999), set: (v) => setStyle({ "border-radius": `${v}px` }, { "border-radius": styleOf().borderRadius }) }), "border-radius"),
    edits(numberField({ label: "Opacity", unit: "%", min: 0, max: 100, get: () => px("opacity") * 100, set: (v) => setStyle({ opacity: v / 100 }) }), "opacity")));
