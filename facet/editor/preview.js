// Turns style edits into one stylesheet inside the iframe. Instant, no agent, no tokens.
import * as state from "./state.js";
import { frame, BREAKPOINT } from "./frame.js";
import { same } from "./target.js";

let transient = null; // e.g. the font under the cursor
export function hover(edit) { transient = edit; paint(); }

export function paint() {
  const doc = frame.doc;
  if (!doc?.head) return;
  let tag = doc.getElementById("facet-preview");
  if (!tag) { tag = doc.createElement("style"); tag.id = "facet-preview"; doc.head.append(tag); }
  const order = { both: 0, desktop: 1, mobile: 1 };
  const list = [...state.all(), ...(transient ? [transient] : [])].filter((e) => e.kind === "style").sort((a, b) => order[a.screen] - order[b.screen]);
  const css = list.map((e) => {
    let q = `[data-tw="${e.tw}"]`;
    if (e.scope === "one") { if (frame.settled) same(e.tw)[e.index]?.setAttribute("data-tw-i", e.index); q += `[data-tw-i="${e.index}"]`; }
    if (e.hide) q += q; // hiding wins over any other change of display
    const rule = `${q}{${e.prop}:${e.to} !important}`;
    if (e.screen === "desktop") return `@media (min-width:${BREAKPOINT}px){${rule}}`;
    if (e.screen === "mobile") return `@media (max-width:${BREAKPOINT - 0.02}px){${rule}}`;
    return rule;
  }).join("\n");
  if (tag.textContent === css) return;
  // An edit lands at once: an element with its own transition would otherwise be read halfway. Edits of the motion itself keep it running.
  const looks = list.filter((e) => !/^(transition|animation)/.test(e.prop)), now = looks.map((e) => e.key + e.to).join();
  if (now === tag.looks) { tag.textContent = css; return; }
  const all = [...new Set([...looks.map((e) => `[data-tw="${e.tw}"]`), ...(tag.touched || [])])];
  tag.looks = now; tag.touched = looks.map((e) => `[data-tw="${e.tw}"]`);
  tag.textContent = `${css}\n${all.join()}{transition:none !important}`;
  for (const q of all) doc.querySelectorAll(q).forEach((n) => frame.win.getComputedStyle(n).opacity);
  tag.textContent = css;
}
