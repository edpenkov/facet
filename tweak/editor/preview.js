// Turns style edits into one stylesheet inside the iframe. Instant, no agent, no tokens.
import * as state from "./state.js";
import { frame, BREAKPOINT } from "./frame.js";
import { same } from "./target.js";

let transient = null; // e.g. the font under the cursor
export const isTrying = () => !!transient;
export function hover(edit) { transient = edit; paint(); }

export function paint() {
  const doc = frame.doc;
  if (!doc?.head) return;
  let tag = doc.getElementById("tweak-preview");
  if (!tag) { tag = doc.createElement("style"); tag.id = "tweak-preview"; doc.head.append(tag); }
  const order = { both: 0, desktop: 1, mobile: 1 };
  const list = [...state.all(), ...(transient ? [transient] : [])].filter((e) => e.kind === "style").sort((a, b) => order[a.screen] - order[b.screen]);
  const css = list.map((e) => {
    let q = `[data-tw="${e.tw}"]`;
    if (e.scope === "one") { same(e.tw)[e.index]?.setAttribute("data-tw-i", e.index); q += `[data-tw-i="${e.index}"]`; }
    const rule = `${q}{${e.prop}:${e.to} !important}`;
    if (e.screen === "desktop") return `@media (min-width:${BREAKPOINT}px){${rule}}`;
    if (e.screen === "mobile") return `@media (max-width:${BREAKPOINT - 0.02}px){${rule}}`;
    return rule;
  }).join("\n");
  if (tag.textContent !== css) tag.textContent = css;
}
