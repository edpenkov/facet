import { h, segmented, syncAll, controlFor, focusControl } from "./ui.js";
import * as state from "./state.js";
import { frame, fit } from "./frame.js";
import { sel, onSelect, beforeSelect, selectEl, toggleEl, reselect, peers, setScope, setScreen, screenFor, same } from "./target.js";
import { paint } from "./preview.js";
import { overlay } from "./overlay.js";
import { typePanel } from "./panels/type.js";
import { spacingPanel, linkFor } from "./panels/spacing.js";
import { layoutPanel, layoutKind, editNote } from "./panels/layout.js";
import { lookPanel } from "./panels/look.js";
import { changesPanel } from "./panels/changes.js";
import { layersPanel } from "./panels/layers.js";
import { motionControl, mountTimeline, renderTimeline, tracksFor, stop, toggle } from "./timeline.js";
import { engines } from "./engines/index.js";
import { apply, copyPrompt, mountApply, unsent } from "./apply.js";
import { setToastHost, toast } from "./toast.js";
import { nameOf } from "./names.js";
import * as picks from "./picks.js";
import { mountTray } from "./tray.js";
import { CSS_TEXT } from "./style.js";

let host, root, shell, ui = {}, tab = "design", leftTab = "layers", mode = "edit", sig = "", ro, mo, wired = false;

export function start() {
  host = document.createElement("div");
  host.id = "facet-root";
  document.body.append(host);
  root = host.attachShadow({ mode: "open" });
  root.append(h("style", {}, CSS_TEXT), h("button", { type: "button", class: "launch", onclick: open }, "Edit design"));
  window.addEventListener("keydown", history, true);
  window.addEventListener("keydown", keys);
  if (sessionStorage.getItem("facet:open")) open();
  return () => { close(); window.removeEventListener("keydown", history, true); window.removeEventListener("keydown", keys); host.remove(); };
}

function open() {
  if (shell) return;
  sessionStorage.setItem("facet:open", "1");
  document.documentElement.style.overflow = "hidden";
  state.restore();
  picks.restore();
  const count = h("button", { type: "button", class: "primary", onclick: apply });
  count.sync = () => { const n = unsent().length; count.textContent = n ? `Apply ${n} ${n === 1 ? "change" : "changes"}` : state.all().length ? "Sent" : "Apply"; count.disabled = !n; };
  const undo = h("button", { type: "button", class: "ghost", onclick: state.undo }, "Undo"), redo = h("button", { type: "button", class: "ghost", onclick: state.redo }, "Redo");
  undo.sync = () => { undo.disabled = !state.canUndo(); redo.disabled = !state.canRedo(); };
  const time = h("button", { type: "button", class: "ghost", onclick: () => { ui.bottom.hidden = !ui.bottom.hidden; if (ui.bottom.hidden) stop(); renderTimeline(); resize(); syncAll(ui.top); } }, "Timeline");
  time.sync = () => time.setAttribute("aria-pressed", String(!ui.bottom?.hidden));

  ui.top = h("header", { class: "top" },
    segmented({ label: "Mode", get: () => mode, set: setMode, options: [{ value: "edit", label: "Edit", title: "Click selects elements" }, { value: "use", label: "Use site", title: "Links and buttons work as usual" }] }),
    undo, redo, h("div", { class: "grow" }),
    segmented({ label: "Screen", get: () => frame.mode, set: setSize, options: [{ value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }] }),
    time, h("div", { class: "grow" }),
    h("button", { type: "button", class: "ghost", onclick: copyPrompt }, "Copy as prompt"), count, h("button", { type: "button", class: "ghost", onclick: close }, "Close"));
  ui.left = h("aside", { class: "left" });
  ui.layer = h("div", { class: "layer" });
  ui.card = h("div", { class: "card", hidden: true, "aria-live": "polite" });
  frame.el = h("iframe", { title: "Your site", src: location.href });
  ui.tray = h("div", { class: "tray", hidden: true, role: "region", "aria-label": "Picked elements" });
  ui.stage = h("main", { class: "stage" }, frame.el, ui.layer, ui.card, ui.tray);
  ui.bottom = h("section", { class: "bottom", hidden: true, "aria-label": "Timeline" });
  ui.right = h("aside", { class: "right" });
  shell = h("div", { class: "shell" }, ui.top, ui.left, ui.stage, ui.right, ui.bottom);
  root.append(shell);
  // The Next.js badge would sit on top of the layers. It stays visible inside the site.
  document.head.append(h("style", { id: "facet-hide-badge" }, "nextjs-portal{display:none}"));

  setToastHost(ui.stage);
  mountTimeline(ui.bottom);
  mountApply(ui.card, () => reload());
  frame.el.addEventListener("load", attach);
  ro = new ResizeObserver(resize); ro.observe(ui.stage);
  overlay.mount(ui.layer);
  mountTray(ui.tray);
  if (!wired) {
    wired = true;
    state.subscribe(changed);
    picks.subscribe(() => { if (shell) { syncAll(ui.top); syncAll(ui.right); } });
    beforeSelect(() => root.activeElement?.blur?.());
    onSelect(() => { if (shell) { drawRight(); drawLeft(); renderTimeline(); } });
    document.addEventListener("facet:sync", () => { if (shell) { syncAll(ui.top); syncAll(ui.right); } });
    document.addEventListener("facet:layers", () => shell && drawLeft());
  }
  syncAll(ui.top); drawLeft(); drawRight();
}
function close() {
  if (!shell) return;
  sessionStorage.removeItem("facet:open");
  stop(); ro?.disconnect(); mo?.disconnect();
  selectEl(null); shell.remove(); shell = null; frame.ready = false;
  document.documentElement.style.overflow = "";
  document.getElementById("facet-hide-badge")?.remove();
}
const resize = () => { if (shell) { fit(ui.stage); renderTimeline(); } };
function setSize(m) { stop(); frame.mode = m; fit(ui.stage); syncAll(ui.top); requestAnimationFrame(() => { syncAll(ui.right); drawRight(); renderTimeline(); }); }
function setMode(m) { mode = m; overlay.hover(null); if (m === "use") selectEl(null); syncAll(ui.top); }
function reload() { stop(); const y = frame.win.scrollY; selectEl(null); frame.scrollTo = y; frame.win.location.reload(); }

function attach() {
  frame.win = frame.el.contentWindow; frame.doc = frame.el.contentDocument; frame.ready = true;
  const d = frame.doc, pick = (e) => (e.target.nodeType === 1 ? e.target : e.target.parentElement)?.closest("[data-tw]");
  const block = (e) => { if (mode === "edit") { e.preventDefault(); e.stopPropagation(); } };
  d.addEventListener("mousemove", (e) => overlay.hover(mode === "edit" ? pick(e) : null), true);
  d.documentElement.addEventListener("mouseleave", () => overlay.hover(null));
  for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "submit"]) d.addEventListener(t, block, true);
  d.addEventListener("click", (e) => { if (mode !== "edit") return; block(e); const el = pick(e); if (picks.LIST && e.shiftKey) return el && picks.toggle(el); tab = "design"; toggleEl(el); }, true);
  frame.win.addEventListener("keydown", history, true);
  frame.win.addEventListener("keydown", keys);
  mo?.disconnect();
  let t;
  mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { if (!shell) return; reselect(); paint(); engines.forEach((e) => e.sync()); drawLeft(); }, 200); });
  mo.observe(d.body, { childList: true, subtree: true });
  // Wait for hydration, then drop edits that no longer point at the same element.
  setTimeout(() => {
    if (!shell) return;
    state.prune((e) => e.page !== undefined || same(e.tw).some((el) => (el.getAttribute("class") || "") === e.className));
    if (frame.scrollTo != null) { frame.win.scrollTo(0, frame.scrollTo); frame.scrollTo = null; }
    changed(); drawLeft();
  }, 400);
  fit(ui.stage); paint(); drawLeft();
}

function changed() {
  if (!shell) return;
  paint();
  engines.forEach((e) => e.sync());
  syncAll(ui.top);
  if (tab === "changes" || signature() !== sig) drawRight(); else syncAll(ui.right);
  renderTimeline();
}
const signature = () => (sel.el?.isConnected ? [tab, sel.tw, sel.index, sel.scope, frame.mode, layoutKind(), tracksFor(sel.el).length].join("|") : tab);

function drawLeft() {
  const tabs = h("div", { class: "tabs" }, segmented({ label: "Left panel", get: () => leftTab, set: (v) => { leftTab = v; drawLeft(); }, options: [{ value: "layers", label: "Layers" }, { value: "components", label: "Components" }] }));
  const y = ui.left.scrollTop;
  ui.left.replaceChildren(tabs, frame.ready ? layersPanel(leftTab) : "");
  ui.left.scrollTop = y;
  ui.left.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
}

/** From a line in Changes to the control that made it, set up so that a new value replaces the old one. */
function goTo(e) {
  const el = same(e.tw)[e.index] || same(e.tw)[0];
  if (!el) return toast("This element is not on the page right now.");
  const motion = !!e.engine, note = e.kind === "note";
  if (mode !== "edit") setMode("edit");
  if (e.screen !== "both" && frame.mode !== e.screen) setSize(e.screen);
  if (note) editNote(e); else if (!motion) linkFor(e);
  tab = "design";
  selectEl(el);
  sel.screen = "auto";
  if (note ? e.screen !== "both" : screenFor(e.prop) !== e.screen) sel.screen = e.screen;
  setScope(e.scope);
  if (motion && ui.bottom.hidden) { ui.bottom.hidden = false; resize(); syncAll(ui.top); }
  el.scrollIntoView({ block: "center" });
  // Switching the screen redraws the panel a frame later.
  setTimeout(() => { const c = shell && (motion ? motionControl(e) : controlFor(ui.right, note ? "note" : e.prop)); if (c) focusControl(c); }, 80);
}

function drawRight() {
  sig = signature();
  const y = ui.right.scrollTop, n = state.all().length;
  const tabs = h("div", { class: "tabs" }, segmented({ label: "Right panel", get: () => tab, set: (v) => { tab = v; drawRight(); }, options: [{ value: "design", label: "Design" }, { value: "changes", label: "Changes" }] }));
  const body = tab === "changes" ? [changesPanel(goTo)] : !sel.el?.isConnected ? [h("p", { class: "empty" }, "Click anything on the page. Drag the pink areas to change spacing, or use the fields here. To ask Claude about an element, drag its layer or its blue label into the chat.")] : [identity(), typePanel(), spacingPanel(), layoutPanel(), lookPanel()];
  ui.right.replaceChildren(tabs, ...body.filter(Boolean));
  ui.right.scrollTop = y;
}

function identity() {
  const el = sel.el, me = nameOf(el), n = peers().length, motion = tracksFor(el).length, owner = el.dataset.twc;
  const path = [];
  for (let p = el.parentElement?.closest("[data-tw]"); p && path.length < 3; p = p.parentElement?.closest("[data-tw]")) path.unshift(p);
  return h("section", { class: "sec id" },
    path.length > 0 && h("div", { class: "crumbs" }, path.map((p) => h("button", { type: "button", onclick: () => selectEl(p) }, nameOf(p).name))),
    h("div", {}, h("b", { class: me.comp ? "c" : "" }, me.name), h("p", {}, `${el.tagName.toLowerCase()}${owner && !me.comp ? ` in ${owner}` : ""}`), h("p", {}, sel.tw.split(":").slice(0, 2).join(", line "))),
    n > 1 && segmented({ label: "Apply to", get: () => sel.scope, set: setScope, options: [{ value: "all", label: `All ${n}` }, { value: "one", label: "Only this one" }] }),
    segmented({ label: "Screens", get: () => sel.screen, set: setScreen, options: [{ value: "auto", label: "Auto", title: "Colours and fonts everywhere, sizes on this screen" }, { value: "both", label: "Both" }, { value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }] }),
    picks.LIST && chatButton(),
    motion > 0 && h("button", { type: "button", class: "ghost", onclick: () => { ui.bottom.hidden = false; resize(); syncAll(ui.top); } }, `Open timeline, ${motion} ${motion === 1 ? "track" : "tracks"}`));
}

function chatButton() {
  const el = sel.el, b = h("button", { type: "button", class: "ghost", title: "Shift+click on the page does the same", onclick: () => picks.toggle(el) });
  b.sync = () => { if (el.isConnected) b.textContent = picks.has(el) ? "Remove from chat list" : "Add to chat list"; };
  b.sync();
  return b;
}

/** The Latin letter on the key, so that shortcuts also work with a Russian layout. */
const letter = (e) => { const k = e.key.toLowerCase(); return /^[^\x00-\x7f]$/.test(k) && /^Key/.test(e.code) ? e.code.slice(3).toLowerCase() : k; };

/** Undo and redo from anywhere in the editor. Runs before the fields, which keep their keys to themselves. */
function history(e) {
  if (!shell || mode === "use" || e.altKey || !(e.metaKey || e.ctrlKey) || letter(e) !== "z") return;
  const field = e.composedPath()[0], words = field.matches?.("textarea, .search");
  if (words && field.value) return; // text being written has its own undo
  e.preventDefault(); e.stopPropagation();
  if (state.isHeld()) return;
  if (field.pending?.()) return field.redraw(); // first drop what was typed but not saved
  if (e.shiftKey) state.redo(); else state.undo();
  if (field.isConnected) field.redraw?.();
}

function keys(e) {
  const typing = /INPUT|TEXTAREA|SELECT/.test(e.composedPath?.()[0]?.tagName || ""), cmd = e.metaKey || e.ctrlKey, k = letter(e);
  if (cmd && k === "e") { e.preventDefault(); return shell ? close() : open(); }
  if (!shell || typing || mode === "use") return;
  if (e.key === "Escape" && sel.el) selectEl(sel.el.parentElement?.closest("[data-tw]"));
  if (e.key === " " && !ui.bottom.hidden) { e.preventDefault(); toggle(); }
}
