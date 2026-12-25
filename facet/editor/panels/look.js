import * as state from "../state.js";
import { edits, h, icon, part, section, numberField } from "../ui.js";
import { frame } from "../frame.js";
import { sel, setStyle, styleOf, px } from "../target.js";
import { insideList } from "../inside.js";
import { play } from "../sound.js";
import { toHex, withAlpha, colorField } from "../color.js";
import { mix } from "../swatches.js";

const CLEAR = "rgba(0, 0, 0, 0)", SIDES = ["top", "right", "bottom", "left"];
const edited = (prop) => state.all().filter((e) => e.kind === "style" && e.prop === prop && e.tw === sel.tw && (e.scope === "all" || e.index === sel.index) && (e.screen === "both" || e.screen === frame.mode));

const checker = () => icon("M2 2h4v4H2zM6 6h4v4H6zM2 10h4v4H2zM10 2h4v4h-4zM10 10h4v4h-4z");

/** One colour: swatch, value, opacity and, where it can be taken away, a square that hides it. */
function tint({ name, prop, get, set, shown, toggle, extra }) {
  const main = edits(colorField({ title: name, get, set, prop, of: () => sel.el }), prop);
  const alpha = numberField({ label: checker(), title: `${name} opacity`, unit: "%", min: 0, max: 100, range: [0, 100], digits: 0, get: () => toHex(get()).alpha * 100, set: (v) => { const own = main.link(); set(own ? mix(own, v / 100) : withAlpha(toHex(get()).hex, v / 100)); } });
  const eye = toggle && h("button", { type: "button", class: "eye", onclick: () => { play("on"); toggle(); } }, h("i"));
  const el = h("div", { class: `tint${toggle ? "" : " fixed"}` }, main, alpha, eye);
  el.open = main.open;
  el.sync = () => { if (!toggle) return; const on = shown(); el.classList.toggle("off", !on); eye.title = on ? `Hide ${name.toLowerCase()}` : `Show ${name.toLowerCase()}`; eye.setAttribute("aria-label", eye.title); eye.setAttribute("aria-pressed", String(on)); };
  el.sync();
  return extra ? h("div", { class: "stack" }, el, extra) : el;
}

function fill() {
  const get = () => styleOf().backgroundColor, shown = () => toHex(get()).alpha > 0, set = (v) => setStyle({ "background-color": v });
  let last = null;
  const before = () => last || edited("background-color").map((e) => e.from).find((v) => toHex(v).alpha > 0);
  const row = tint({ name: "Fill", prop: "background-color", set, shown, get: () => (shown() ? get() : before() || get()), toggle: () => { if (shown()) { last = get(); set(CLEAR); } else set(before()); } });
  const head = part("Fill", () => { set("#d9d9d9"); row.open(); });
  head.sync = () => { const has = shown() || !!before(); row.hidden = !has; head.plus.hidden = has; };
  head.sync();
  return [head, row];
}

function stroke() {
  const wide = () => SIDES.filter((s) => px(`border-${s}-width`) > 0), shown = () => wide().length > 0;
  const width = () => styleOf().getPropertyValue("border-width"), set = (v) => setStyle({ "border-color": v });
  const get = () => styleOf().getPropertyValue(`border-${wide()[0] || "top"}-color`);
  let last = null;
  const before = () => last || edited("border-width").map((e) => e.from).find((v) => parseFloat(v) || / [1-9]/.test(v));
  const toggle = () => {
    if (!shown()) return setStyle({ "border-width": before() });
    // A stroke that was added here goes away as a whole.
    if (edited("border-width").some((e) => e.from === "0px")) return state.remove(["border-width", "border-style", "border-color"].flatMap(edited).map((e) => e.key));
    last = width(); setStyle({ "border-width": "0px" });
  };
  const size = edits(numberField({ label: "Width", title: "Stroke width", min: 0, range: [0, 16], get: () => px(`border-${wide()[0] || "top"}-width`), set: (v) => { const on = wide(), all = !on.length || on.length === 4; setStyle({ "border-width": all ? `${v}px` : SIDES.map((s) => (on.includes(s) ? `${v}px` : "0px")).join(" ") }); } }), "border-width", "border-style");
  const row = tint({ name: "Stroke", prop: "border-color", get, set, shown, toggle, extra: size });
  const head = part("Stroke", () => setStyle({ "border-width": "1px", "border-color": "#000000", ...(styleOf().borderTopStyle === "none" ? { "border-style": "solid" } : {}) }));
  head.sync = () => { const has = shown() || !!before(); row.hidden = !has; head.plus.hidden = has; };
  head.sync();
  return [head, row];
}

export const lookPanel = () => section("Appearance",
  edits(numberField({ label: "Opacity", unit: "%", min: 0, max: 100, get: () => px("opacity") * 100, set: (v) => setStyle({ opacity: v / 100 }) }), "opacity"),
  part("Text"), tint({ name: "Text", prop: "color", get: () => styleOf().color, set: (v) => setStyle({ color: v }) }), insideList("color"),
  ...fill(), insideList("background-color"), ...stroke());
