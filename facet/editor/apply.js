// Sends a batch to Claude Code and follows it: waiting, working, question, done.
import { h } from "./ui.js";
import * as state from "./state.js";
import { SIZES, BREAKPOINT, frame } from "./frame.js";
import { toast } from "./toast.js";

const KEY = "facet:batch";
let card, timer, onDone, shown = "", queue = [], sending = false;
export function mountApply(el, done) { card = el; onDone = done; queue = [].concat(JSON.parse(sessionStorage.getItem(KEY)) || []); follow(); }
function keep(list) {
  queue = list;
  if (list.length) sessionStorage.setItem(KEY, JSON.stringify(list)); else sessionStorage.removeItem(KEY);
  document.dispatchEvent(new Event("facet:sync"));
}
/** Edits that Claude does not have yet. The latest value sent for an edit is the one that counts. */
export function unsent(edits = state.all(), batches = queue) {
  const sent = Object.assign({}, ...batches.map((b) => b.sent));
  return edits.filter((e) => !(e.key in sent) || String(sent[e.key]) !== String(e.to));
}

/** Group raw edits into what a person would call one change. */
export function serialize(edits = state.all()) {
  const out = new Map();
  for (const e of edits) {
    const k = [e.kind, e.tw, e.scope, e.scope === "one" ? e.index : "", e.screen, e.group || "", e.kind === "note" ? e.key : "", e.engine || ""].join("|");
    if (!out.has(k)) out.set(k, { kind: e.kind, source: e.tw.split("#")[0], ...(e.tw.includes("#") ? { passedClass: e.tw.split("#")[1] } : {}), component: e.component, tag: e.tag, className: e.className, text: e.text, scope: e.scope, ...(e.scope === "one" ? { instance: e.index + 1 } : {}), count: e.count, screen: e.screen, ...(e.engine ? { engine: e.engine } : {}), ...(e.vars ? { vars: e.vars } : {}), ...(e.track ? { track: e.track } : {}), ...(e.kind === "note" ? { request: e.to } : { changes: {} }) });
    const g = out.get(k);
    if (e.kind === "note") continue;
    const ms = e.engine === "gsap" && e.prop !== "ease", v = (x) => (ms ? `${Number(x) / 1000}s` : x);
    g.changes[e.prop] = { from: v(e.from), to: v(e.to) };
    if (e.googleFont) g.googleFont = e.googleFont;
  }
  return [...out.values()];
}
const page = () => ({ path: frame.win.location.pathname, desktop: SIZES.desktop, mobile: SIZES.mobile, breakpoint: BREAKPOINT });

export async function apply() {
  const edits = unsent();
  if (sending) return;
  if (!edits.length) return toast(state.all().length ? "Claude already has these changes." : "Nothing to apply yet.");
  sending = true;
  const r = await fetch("/api/facet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page: page(), edits: serialize(edits) }) }).catch(() => null);
  sending = false;
  if (!r?.ok) return toast("Could not save the batch. Is the dev server running?");
  const b = await r.json(), saved = { id: b.id, sent: Object.fromEntries(edits.map((e) => [e.key, e.to])) };
  keep([...queue, saved]);
  document.dispatchEvent(new Event("facet:sent"));
  follow();
}
/** Send picked elements with comments. Same inbox as Apply, but nothing is previewed. */
export async function sendRefs(refs, note) {
  if (queue.length) { toast("Claude still has the previous batch. Send this one after it."); return false; }
  const r = await fetch("/api/facet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page: page(), note, edits: refs }) }).catch(() => null);
  if (!r?.ok) { toast("Could not send. Is the dev server running?"); return false; }
  const saved = { id: (await r.json()).id, sent: null };
  keep([saved]);
  follow();
  return true;
}
export async function copyPrompt() {
  const text = `Apply these visual edits to the source. Follow the rules in .claude/commands/facet.md, but work only on this batch and do not call the facet tools.\n\n${JSON.stringify({ page: page(), edits: serialize() }, null, 1)}`;
  try { await navigator.clipboard.writeText(text); toast("Copied. Paste it into Claude Code."); } catch { toast("The browser blocked the clipboard."); }
}

/** Watch the batches in the order they were sent. */
function follow() {
  clearInterval(timer); shown = "";
  if (!queue.length) { card.hidden = true; card.replaceChildren(); return; }
  const first = queue[0];
  const tick = async () => {
    const r = await fetch(`/api/facet?id=${first.id}`).then((x) => x.json()).catch(() => null);
    if (!r || queue[0] !== first) return;
    const b = r.batch;
    if (b && b.status !== "done" && b.status !== "failed") return draw(b, r.agent);
    keep(queue.slice(1));
    if (b?.status === "done") { if (first.sent) state.settle(first.sent); document.dispatchEvent(new Event("facet:done")); onDone(); }
    if (b) toast(b.status === "done" ? b.summary || "Applied." : `Not applied: ${b.summary}`);
    follow();
  };
  timer = setInterval(tick, 900); tick();
}

function draw(b, agent) {
  const answered = b.status === "question" && b.answer != null;
  const s = b.status === "question" && !answered ? `q${b.question.text}` : b.status === "pending" ? `p${agent}` : "w";
  if (s === shown) return;
  shown = s; card.hidden = false;
  if (s[0] === "q") {
    const input = h("input", { class: "search", placeholder: "Or answer in your own words" });
    const send = (answer) => { if (!answer) return; shown = "w"; card.replaceChildren(h("p", {}, "Sent. Claude is finishing the change.")); fetch("/api/facet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: b.id, answer }) }); };
    input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") send(input.value.trim()); });
    card.replaceChildren(h("b", {}, "Claude asks"), h("p", {}, b.question.text), ...(b.question.options || []).map((o) => h("button", { type: "button", class: "ghost wide", onclick: () => send(o) }, o)), input);
  } else if (s[0] === "p") {
    card.replaceChildren(h("b", {}, agent ? "Sending to Claude Code" : "Waiting for Claude Code"), h("p", {}, agent ? "It will pick this up in a moment." : "Run /facet in Claude Code in this project. Your edits are saved."));
  } else card.replaceChildren(h("b", {}, "Claude is writing the code"), h("p", {}, "You can keep editing. New changes go into the next batch."));
}
