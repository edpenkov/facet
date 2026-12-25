import { h } from "../ui.js";
import * as state from "../state.js";
import { same, selectEl } from "../target.js";

const short = (e) => { const v = (x) => (e.engine === "gsap" && e.prop !== "ease" ? `${x}ms` : String(x)); return e.kind === "note" ? e.to : `${v(e.from)} → ${v(e.to)}`; };
export function changesPanel(goTo) {
  const groups = new Map();
  for (const e of state.all()) { const k = `${e.tw}|${e.scope}|${e.index * (e.scope === "one")}|${e.screen}`; groups.set(k, [...(groups.get(k) || []), e]); }
  if (!groups.size) return h("p", { class: "empty" }, "No changes yet. Everything you adjust shows up here before it goes to Claude Code.");
  return h("div", { class: "changes" }, [...groups.values()].map((list) => {
    const e = list[0];
    const where = [e.count > 1 && (e.scope === "one" ? `only no. ${e.index + 1}` : `all ${e.count}`), e.screen !== "both" && e.screen].filter(Boolean).join(", ");
    return h("section", { class: "sec" },
      h("button", { type: "button", class: "who", onclick: () => selectEl(same(e.tw)[e.index] || same(e.tw)[0]) }, h("b", {}, e.name || e.tag), where && h("span", {}, where)),
      list.map((x) => h("div", { class: "change" }, h("button", { type: "button", class: "goto", title: "Go to this control", onclick: () => goTo(x) }, h("span", {}, x.kind === "note" ? "Request" : x.hide ? (x.to === "none" ? "Hidden" : "Shown") : x.prop.replace(/-/g, " ")), h("p", {}, short(x))), h("button", { type: "button", "aria-label": `Remove ${x.prop}`, onclick: () => state.remove([x.key]) }, "Remove"))));
  }));
}
