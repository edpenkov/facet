// The list at the bottom of the stage: picked elements, a comment for each, one message for all.
import { h } from "./ui.js";
import * as picks from "./picks.js";
import { selectEl } from "./target.js";
import { overlay } from "./overlay.js";
import { sendRefs } from "./apply.js";
import { toast } from "./toast.js";

let el, dragging = false, wired = false;

export function mountTray(node) {
  if (!picks.LIST) return;
  el = node; dragging = false;
  el.addEventListener("dragover", (e) => { if (picks.accepts(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
  el.addEventListener("drop", (e) => { if (!picks.accepts(e)) return;
    e.preventDefault();
    dragging = false; // adding redraws the source, and then the browser may never send dragend
    picks.dropRefs(e); draw(); });
  if (!wired) {
    wired = true;
    picks.subscribe(draw);
    document.addEventListener("facet:drag", (e) => { dragging = e.detail; draw(); });
  }
  draw();
}

async function copy() {
  try { await navigator.clipboard.writeText(picks.toText(picks.list(), picks.text())); toast("Copied. Paste it into the chat."); } catch { toast("The browser blocked the clipboard."); }
}
async function send() {
  const refs = picks.list();
  if (!picks.text().trim() && !refs.some((p) => p.comment.trim())) return toast("Write a comment or a message first.");
  if (await sendRefs(picks.toEdits(), picks.text().trim())) picks.clear();
}
const typing = (e) => { e.stopPropagation(); if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } };

function draw() {
  if (!el) return;
  const refs = picks.list();
  el.hidden = !refs.length && !dragging;
  // Removing the dragged node would cancel the drag, so only the empty tray is redrawn while dragging.
  if (dragging && refs.length && el.querySelector(".pick")) return;
  if (!refs.length) return el.replaceChildren(h("p", { class: "dropzone" }, "Drop here to collect, or drop straight into your chat"));
  const y = el.querySelector(".picks")?.scrollTop || 0;
  el.replaceChildren(
    h("div", { class: "trayhead" },
      h("b", { draggable: "true", title: "Drag the whole list into a chat", ondragstart: (e) => picks.dragRefs(e, picks.list(), picks.text()), ondragend: picks.dragEnd }, `${refs.length} ${refs.length === 1 ? "element" : "elements"}`),
      h("button", { type: "button", class: "quiet", onclick: picks.clear }, "Clear")),
    h("div", { class: "picks" }, refs.map((p, i) => h("div", { class: "pick", onpointerenter: () => overlay.hover(picks.elementOf(p)), onpointerleave: () => overlay.hover(null) },
      h("button", { type: "button", class: "pickname", draggable: "true", title: `${p.tw}\nDrag into a chat`, ondragstart: (e) => picks.dragRefs(e, [p]), ondragend: picks.dragEnd, onclick: () => { const n = picks.elementOf(p); if (!n) return toast(`This element is on ${p.page}`); selectEl(n); n.scrollIntoView({ block: "center", behavior: "smooth" }); } }, h("i", {}, String(i + 1)), h("span", {}, p.name)),
      h("input", { class: "search", "aria-label": `Comment for element ${i + 1}`, placeholder: p.text ? p.text.slice(0, 40) : "Comment", value: p.comment, oninput: (e) => picks.comment(p, e.target.value), onkeydown: typing }),
      h("button", { type: "button", class: "quiet", "aria-label": `Remove element ${i + 1}`, onclick: () => { overlay.hover(null); picks.remove(p); } }, "×")))),
    h("textarea", { rows: 2, "aria-label": "Message about all elements", placeholder: "Ask or request something about all of them, e.g. make 1 and 3 match", value: picks.text(), oninput: (e) => picks.setText(e.target.value), onkeydown: typing }),
    h("div", { class: "trayfoot" },
      h("button", { type: "button", class: "ghost", onclick: copy }, "Copy for chat"),
      h("button", { type: "button", class: "primary", title: "Cmd+Enter", onclick: send }, "Send to Claude")));
  el.querySelector(".picks").scrollTop = y;
}
