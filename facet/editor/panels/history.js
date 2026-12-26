// The history: every Apply is a step. Going to one and joining a branch is done by facet/history.mjs, without Claude.
import { h, icon } from "../ui.js";
import { toast } from "../toast.js";
import { play } from "../sound.js";
import { lanes } from "../lanes.js";

let log = null, opened = undefined, busy = false, wired = false, redraw = () => {}, moved = () => {};
/** draw: the list has to be drawn again; done: the code of the site was changed. */
export function mountHistory(draw, done) { redraw = draw; moved = done; if (!wired) document.addEventListener("facet:done", () => log && refresh()); wired = true; }
export async function refresh() { log = await fetch("/api/facet?history=1").then((r) => r.json()).catch(() => log); redraw(); }
export const isAsking = () => !!log?.trial;

async function run(body, said) {
  if (busy) return;
  busy = true;
  const r = await fetch("/api/facet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.json()).catch(() => ({ error: "Could not reach the dev server." }));
  busy = false;
  if (r.error) return toast(r.error);
  log = r; redraw(); moved();
  toast(r.left ? `Left as you changed them: ${r.left.join(", ")}` : r.trial ? "Some code differs. Choose what to keep." : said);
}

const ago = (t) => { const m = Math.round((Date.now() - t) / 6e4), d = new Date(t); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 720 ? `${Math.round(m / 60)} h ago` : d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
const count = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
const X = (lane) => `${9 + Math.min(lane, 5) * 10}px`;
function rail(r, now) {
  const line = (cls, lane, more) => h("i", { class: cls, style: { left: X(lane), ...more } });
  return h("span", { class: "rail", "aria-hidden": "true" }, r.up.map((l) => line("up", l)), r.down.map((l) => line("down", l)), r.forks.map((l) => line("fork", r.lane, { width: `calc(${X(l)} - ${X(r.lane)})` })), line(`knot${now ? " here" : ""}`, r.lane));
}
const isAhead = (id) => { for (let n = log.nodes.find((x) => x.id === id); n; n = log.nodes.find((x) => x.id === n.parent)) if (n.parent === log.at) return true; return false; };

function details(n) {
  const here = (n?.id ?? null) === log.at;
  return h("div", { class: "stepmore" },
    n?.edits.map((e) => h("div", { class: "asked" }, h("b", {}, e.name), h("span", {}, [e.text, e.only && `no. ${e.only}`, e.screen].filter(Boolean).join(", ")), e.changes.map(([prop, from, to]) => h("p", {}, `${prop.replace(/-/g, " ")}: ${from || "none"} → ${to || "none"}`)))),
    n && h("p", { class: "files" }, n.files.join(", ")),
    !log.trial && (here ? h("p", { class: "files" }, "The site is at this step.") : h("div", { class: "pair" },
      h("button", { type: "button", class: "ghost", title: "The code of the site becomes as it was at this step. What was written by hand stays", onclick: () => run({ history: "go", id: n?.id ?? null }, n ? "The site is at this step now." : "The site is as it was before the first step.") }, "Go here"),
      n && !n.has && !isAhead(n.id) && h("button", { type: "button", class: "ghost", title: "Adds the changes of this branch to the current one", onclick: () => run({ history: "join", id: n.id }, "Joined.") }, "Join to current"))));
}

/** Both answers are shown on the page as soon as they are chosen. */
function choices() {
  const { kind, asks } = log.trial;
  return h("section", { class: "sec choose" }, h("b", {}, kind === "join" ? "Both branches changed this" : "Changed again since this step"), h("p", {}, "Choose what to keep. The page shows it at once."),
    asks.map((a) => h("div", { class: "ask" }, h("p", { class: "files" }, `${a.file}${a.line ? `:${a.line}` : ""}`), h("div", { class: "two", role: "group", "aria-label": a.file },
      [["now", "Now", a.now], ["step", kind === "join" ? "Other branch" : "This step", a.step]].map(([side, name, code]) => h("button", { type: "button", "aria-pressed": String(a.pick === side), onclick: () => a.pick !== side && run({ history: "pick", key: a.key, side }, "Shown on the page.") }, h("span", {}, name), h("code", {}, code?.trim() || "nothing")))))),
    h("div", { class: "pair" }, h("button", { type: "button", class: "primary", onclick: () => run({ history: "keep" }, "Kept.") }, "Keep"), h("button", { type: "button", class: "ghost", onclick: () => run({ history: "cancel" }, "All is as before.") }, "Cancel")));
}

export function historyPanel() {
  if (!log) return h("p", { class: "empty" }, "Loading the history.");
  if (!log.nodes.length) return h("p", { class: "empty" }, "No steps yet. Every Apply that Claude Code finishes becomes a step here, and you can go back to any of them.");
  const by = new Map(log.nodes.map((n) => [n.id, n])), rows = lanes(log.nodes, log.at), wide = Math.max(...rows.flatMap((r) => [r.lane, ...r.up, ...r.down]));
  return h("div", { class: "past", style: `--rail:calc(${X(wide)} + 12px)` }, log.trial && choices(), h("section", { class: "sec steplist" }, rows.map((r) => {
    const n = by.get(r.id), now = r.id === log.at, open = opened === r.id;
    const words = n ? [ago(n.time), n.joined ? "" : count(n.edits.reduce((s, e) => s + e.changes.length, 0), "change"), n.page !== "/" && n.page].filter(Boolean).join(", ") : "Before the first step";
    return h("div", { class: `stepline${now ? " here" : ""}${n && !n.has ? " other" : ""}` }, rail(r, now),
      h("button", { type: "button", class: "stephead", "aria-expanded": String(open), ...(now && { "aria-current": "step" }), onclick: () => { opened = open ? undefined : r.id; play(open ? "close" : "open"); redraw(); } }, h("b", {}, n ? n.name : "Start"), h("span", {}, words)),
      open && details(n));
  })));
}
export const CLOCK = "M2.5 8a5.5 5.5 0 1 0 5.5-5.5 6 6 0 0 0-4.1 1.7L2.5 5.6M2.5 2.5v3.1h3.1M8 5v3.2l2.2 1.3";
