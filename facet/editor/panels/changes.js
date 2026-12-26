import { h, icon } from "../ui.js";
import * as state from "../state.js";
import { same, selectEl } from "../target.js";

const words = (s) => { const t = s.replace(/\n/g, " ↵ "); return t.length > 60 ? `${t.slice(0, 58)}…` : t || "nothing"; };
// A fully round corner is a huge number.
const short = (e) => { if (e.kind === "text") return `${words(e.from)} → ${words(e.to)}`; const v = (x) => (e.engine === "gsap" && e.prop !== "ease" ? `${x}ms` : String(x).replace(/[\d.]+e\+\d+px/g, "full")); return `${v(e.from)} → ${v(e.to)}`; };
export function changesPanel(goTo) {
  const groups = new Map();
  for (const e of state.all()) { const k = `${e.tw}|${e.scope}|${e.index * (e.scope === "one")}|${e.screen}`; groups.set(k, [...(groups.get(k) || []), e]); }
  if (!groups.size) return h("p", { class: "empty" }, "No changes yet. Everything you adjust shows up here before it goes to Claude Code.");
  const every = h("button", { type: "button", class: "ghost wide", title: "Cmd+Z brings them back", onclick: () => state.remove(state.all().map((e) => e.key)) }, "Remove all changes");
  return h("section", { class: "sec edits" }, [...groups.values()].map((list) => {
    const e = list[0];
    const where = [e.count > 1 && (e.scope === "one" ? `only no. ${e.index + 1}` : `all ${e.count}`), e.aim ? `both, drawn on ${e.screen}` : e.screen !== "both" && e.screen].filter(Boolean).join(", ");
    return h("div", {},
      h("button", { type: "button", class: "who", onclick: () => selectEl(same(e.tw)[e.index] || same(e.tw)[0]) }, h("b", {}, e.name || e.tag), where && h("span", {}, where)),
      list.map((x) => h("div", { class: "change" }, h("button", { type: "button", class: "goto", title: "Go to this control", onclick: () => goTo(x) }, h("span", {}, x.hide ? (x.to === "none" ? "Hidden" : "Shown") : x.prop.replace(/-/g, " ")), h("p", {}, short(x))), h("button", { type: "button", class: "bin", title: "Remove this change", "aria-label": `Remove ${x.prop}`, onclick: () => state.remove([x.key]) }, icon("M3.5 5.5h9M6.5 5.5v-2h3v2M4.5 5.5v7h7v-7")))));
  }), h("div", { class: "every" }, every));
}
