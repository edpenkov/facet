import { h, icon, segmented, syncAll, controlFor, focusControl } from "./ui.js";
import * as state from "./state.js";
import { frame, fit } from "./frame.js";
import { sel, onSelect, beforeSelect, selectEl, toggleEl, reselect, peers, setScope, setScreen, screenFor, same } from "./target.js";
import { paint } from "./preview.js";
import { overlay } from "./overlay.js";
import { typePanel } from "./panels/type.js";
import { positionPanel } from "./panels/position.js";
import { mountMove } from "./place.js";
import { mountZoom, zoomIn, resetZoom } from "./zoom.js";
import { closeTint } from "./picker.js";
import { spacingPanel, linkFor } from "./panels/spacing.js";
import { layoutPanel, layoutKind } from "./panels/layout.js";
import { lookPanel } from "./panels/look.js";
import { changesPanel } from "./panels/changes.js";
import { layersPanel, pointAt, layerView, setLayerView } from "./panels/layers.js";
import { motionControl, mountTimeline, timelineEdge, renderTimeline, setUnfolded, hasMotion, tracksFor, stop, toggle } from "./timeline.js";
import { engines } from "./engines/index.js";
import { apply, copyPrompt, mountApply, unsent } from "./apply.js";
import { setToastHost, toast } from "./toast.js";
import { nameOf } from "./names.js";
import { iconOf, LAYERS, COMPONENT } from "./icons.js";
import { mountPeek, hidePeek, preparePeek } from "./peek.js";
import { mountResize } from "./resize.js";
import { mountMap, drawMap } from "./map.js";
import * as sound from "./sound.js";
import * as picks from "./picks.js";
import { mountTray } from "./tray.js";
import { CSS_TEXT, FONT } from "./style.js";

let host, root, shell, ui = {}, tab = "design", leftTab = "layers", mode = "edit", shown = null, sig = "", ro, mo, wired = false;
const RAIL = "facet:rail";
let listed = null; // the selection the list was last scrolled to
let rail = false; // layers folded into a column of icons
try { rail = localStorage.getItem(RAIL) === "1"; } catch {}

export function start() {
  host = document.createElement("div");
  host.id = "facet-root";
  document.body.append(host);
  root = host.attachShadow({ mode: "open" });
  if (!document.getElementById(FONT.id)) document.head.append(h("link", { rel: "stylesheet", ...FONT }));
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
  const square = (label, d, onclick) => h("button", { type: "button", class: "square", title: label, "aria-label": label, onclick }, icon(d));
  const undo = square("Undo, Cmd+Z", "M3.5 6.5h6a3 3 0 0 1 0 6H6M6 3.5l-3 3 3 3", state.undo), redo = square("Redo, Cmd+Shift+Z", "M12.5 6.5h-6a3 3 0 0 0 0 6H10M10 3.5l3 3-3 3", state.redo);
  undo.sync = () => { undo.disabled = !state.canUndo(); redo.disabled = !state.canRedo(); };
  const noise = square("Sounds", "M2.5 6.2v3.6h2.3L8 12.5v-9L4.8 6.2zM10.5 6a2.8 2.8 0 0 1 0 4M12.3 4.2a5.4 5.4 0 0 1 0 7.6", () => { sound.setOn(!sound.isOn()); noise.sync(); });
  const frames = square("Hide frames on the page, H", "M4 4h8v8H4zM2.5 2.5h3v3h-3zM10.5 2.5h3v3h-3zM2.5 10.5h3v3h-3zM10.5 10.5h3v3h-3z", () => { overlay.setBare(!overlay.isBare()); frames.sync(); });
  frames.sync = () => frames.setAttribute("aria-pressed", String(overlay.isBare()));
  noise.sync = () => noise.setAttribute("aria-pressed", String(sound.isOn()));

  ui.top = h("header", { class: "top" },
    segmented({ label: "Mode", get: () => mode, set: setMode, options: [{ value: "edit", label: "Edit", title: "Click selects elements" }, { value: "use", label: "Use site", title: "Links and buttons work as usual" }] }),
    undo, redo, h("div", { class: "grow" }),
    segmented({ label: "Screen", get: () => frame.mode, set: setSize, options: [{ value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }] }),
    h("div", { class: "grow" }), frames, noise,
    h("button", { type: "button", class: "ghost", onclick: copyPrompt }, "Copy prompt"), count, h("button", { type: "button", class: "ghost", onclick: close }, "Close"));
  ui.left = h("aside", { class: "left", onpointerleave: hidePeek });
  ui.layer = h("div", { class: "layer" });
  ui.card = h("div", { class: "card", hidden: true, "aria-live": "polite" });
  frame.el = h("iframe", { title: "Your site", src: location.href });
  ui.tray = h("div", { class: "tray", hidden: true, role: "region", "aria-label": "Picked elements" });
  ui.stage = h("main", { class: "stage" }, frame.el, ui.layer, ui.card, ui.tray);
  ui.bottom = h("section", { class: "bottom", "aria-label": "Timeline" });
  ui.right = h("aside", { class: "right" });
  shell = h("div", { class: "shell" }, ui.top, ui.left, ui.stage, ui.right, ui.bottom);
  root.append(shell);
  mountPeek(shell);
  mountResize(shell, { is: () => rail, set: setRail });
  mountMap(ui.stage);
  mountZoom(ui.stage);
  shell.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.matches(".primary, .layers button, .compitem button, .railbtn, .tw, .twist, .srow")) sound.play(b.hasAttribute("aria-pressed") ? "on" : "press"); });
  // The Next.js badge would sit on top of the layers. It stays visible inside the site.
  document.head.append(h("style", { id: "facet-hide-badge" }, "nextjs-portal{display:none}"));

  setToastHost(ui.stage);
  mountTimeline(ui.bottom); shell.append(timelineEdge());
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
    onSelect(() => { if (shell) { if (sel.el !== shown) sound.play("select"); drawMap(); drawRight(); drawLeft(); renderTimeline(); } });
    document.addEventListener("facet:sync", () => { if (shell) { syncAll(ui.top); syncAll(ui.right); } });
    document.addEventListener("facet:sent", () => sound.play("sent"));
    document.addEventListener("facet:done", () => sound.play("done"));
    document.addEventListener("facet:layers", () => shell && drawLeft());
  }
  syncAll(ui.top); drawLeft(); drawRight();
}
function close() {
  if (!shell) return;
  sessionStorage.removeItem("facet:open");
  stop(); closeTint(); hidePeek(); ro?.disconnect(); mo?.disconnect();
  selectEl(null); shell.remove(); shell = null; frame.ready = false;
  document.documentElement.style.overflow = "";
  document.getElementById("facet-hide-badge")?.remove();
}
const resize = () => { if (shell) { fit(ui.stage); renderTimeline(); } };
function setSize(m) { stop(); resetZoom(); frame.mode = m; fit(ui.stage); preparePeek(); syncAll(ui.top); requestAnimationFrame(() => { syncAll(ui.left); syncAll(ui.right); drawRight(); renderTimeline(); }); }
function setMode(m) { mode = m; overlay.hover(null); if (m === "use") selectEl(null); syncAll(ui.top); }
function reload() { stop(); const y = frame.win.scrollY; selectEl(null); frame.scrollTo = y; frame.win.location.reload(); }

function attach() {
  frame.win = frame.el.contentWindow; frame.doc = frame.el.contentDocument; frame.ready = true; frame.settled = false; // React compares attributes while it starts, so none are added before that
  const d = frame.doc, pick = (e) => (e.target.nodeType === 1 ? e.target : e.target.parentElement)?.closest("[data-tw]");
  const block = (e) => { if (mode === "edit") { e.preventDefault(); e.stopPropagation(); } };
  const point = (el) => { overlay.hover(el); if (!state.isHeld()) pointAt(el); };
  d.addEventListener("mousemove", (e) => point(mode === "edit" ? pick(e) : null), true);
  d.documentElement.addEventListener("mouseleave", () => point(null));
  zoomIn(frame.win);
  const justMoved = mountMove(d, () => mode === "edit");
  d.addEventListener("pointerdown", closeTint, true);
  for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "submit"]) d.addEventListener(t, block, true);
  d.addEventListener("click", (e) => { if (mode !== "edit") return; block(e); if (justMoved()) return; const el = pick(e); if (picks.LIST && e.shiftKey) return el && picks.toggle(el); tab = "design"; toggleEl(el); }, true);
  frame.win.addEventListener("keydown", history, true);
  frame.win.addEventListener("keydown", keys);
  mo?.disconnect();
  let t;
  mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { if (!shell) return; reselect(); paint(); engines.forEach((e) => e.sync()); drawLeft(); }, 200); });
  mo.observe(d.body, { childList: true, subtree: true });
  // Wait for hydration, then drop edits that no longer point at the same element.
  setTimeout(() => {
    if (!shell) return;
    frame.settled = true;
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
  preparePeek(); drawMap();
  syncAll(ui.top); syncAll(ui.left);
  if (tab === "changes" || signature() !== sig) drawRight(); else syncAll(ui.right);
  renderTimeline();
}
const signature = () => (sel.el?.isConnected ? [tab, sel.tw, sel.index, sel.scope, frame.mode, layoutKind(), tracksFor(sel.el).length].join("|") : tab);

function setRail(on) {
  if (on === rail) return;
  rail = on;
  try { localStorage.setItem(RAIL, rail ? "1" : ""); } catch {}
  sound.play(rail ? "close" : "open"); hidePeek(); drawLeft();
}
/** The head of the left side. It stays the same element while layers are redrawn, so that what slides out under the pointer does not jump. */
function leftHead() {
  const key = `${rail}|${leftTab}`;
  if (ui.head?.key === key && ui.head.parentNode === ui.left) return ui.head;
  const name = rail ? "Unfold the layers" : "Fold the layers into icons";
  const fold = h("button", { type: "button", class: "square railbtn", title: name, "aria-label": name, "aria-expanded": String(!rail), onclick: () => setRail(!rail) }, icon(rail ? "M6.5 5 9.5 8 6.5 11" : "M9.5 5 6.5 8 9.5 11"));
  const named = (d, text) => h("span", {}, icon(d, 14), h("b", {}, text));
  const names = !rail && segmented({ label: "Left panel", get: () => leftTab, set: (v) => { leftTab = v; drawLeft(); }, options: [{ value: "layers", label: "Layers", icon: named(LAYERS, "Layers") }, { value: "components", label: "Components", icon: named(COMPONENT, "Components") }] });
  if (names) {
    names.classList.add("names");
    if (leftTab === "layers") {
      const mark = () => names.classList.toggle("only", layerView() === "current");
      const view = segmented({ label: "Which layers", get: layerView, set: (v) => { setLayerView(v); view.sync(); mark(); listed = null; drawLeft(); }, options: [{ value: "all", label: "All", title: "All layers of the page" }, { value: "current", label: "Current", title: "Only the selected layer, its parents and what is inside" }] });
      view.classList.add("view"); names.classList.add("sliding"); mark();
      names.firstElementChild.after(view);
    }
  }
  ui.head = h("div", { class: "tabs" }, names, fold);
  ui.head.key = key;
  return ui.head;
}
function drawLeft() {
  shell.classList.toggle("rail", rail);
  const head = leftHead(), body = frame.ready ? layersPanel(rail ? "layers" : leftTab) : "";
  const y = ui.left.scrollTop;
  if (head.parentNode === ui.left) { while (head.nextSibling) head.nextSibling.remove(); ui.left.append(body); } else ui.left.replaceChildren(head, body);
  ui.left.scrollTop = y;
  drawMap();
  preparePeek();
  // Only a new selection moves the list, otherwise a redraw would undo scrolling by hand.
  if (sel.el !== listed) { listed = sel.el; ui.left.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }); }
}

/** From a line in Changes to the control that made it, set up so that a new value replaces the old one. */
function goTo(e) {
  const el = same(e.tw)[e.index] || same(e.tw)[0];
  if (!el) return toast("This element is not on the page right now.");
  const motion = !!e.engine;
  if (mode !== "edit") setMode("edit");
  if (e.screen !== "both" && frame.mode !== e.screen) setSize(e.screen);
  if (!motion) linkFor(e);
  tab = "design";
  selectEl(el);
  sel.screen = "auto";
  if (screenFor(e.prop) !== e.screen) sel.screen = e.screen;
  setScope(e.scope);
  if (motion) setUnfolded(true);
  el.scrollIntoView({ block: "center" });
  // Switching the screen redraws the panel a frame later.
  setTimeout(() => { const c = shell && (motion ? motionControl(e) : controlFor(ui.right, e.prop)); if (c) focusControl(c); }, 80);
}

function drawRight() {
  sig = signature();
  const y = ui.right.scrollTop, n = state.all().length;
  const tabs = h("div", { class: "tabs" }, segmented({ label: "Right panel", get: () => tab, set: (v) => { tab = v; drawRight(); }, options: [{ value: "design", label: "Design" }, { value: "changes", label: "Changes" }] }));
  const body = tab === "changes" ? [changesPanel(goTo)] : !sel.el?.isConnected ? [h("p", { class: "empty" }, "Click anything on the page. Drag the blue areas to change spacing, or use the fields here. To ask Claude about an element, drag its layer or its name on the page into the chat.")] : [identity(), positionPanel(), typePanel(), spacingPanel(), layoutPanel(), lookPanel()];
  ui.right.classList.toggle("fresh", sel.el !== shown); shown = sel.el;
  ui.right.replaceChildren(tabs, ...body.filter(Boolean));
  ui.right.scrollTop = y;
}

/** All parents in one line, the nearest at the right end. A long path scrolls sideways. */
function crumbs(path) {
  const el = h("nav", { class: "crumbs", "aria-label": "Parents of this element" }, path.map((p) => { const me = nameOf(p); return h("button", { type: "button", class: me.comp ? "c" : "", title: `Select ${me.name}`, onclick: () => { overlay.hover(null); selectEl(p); }, onpointerenter: () => overlay.hover(p), onpointerleave: () => overlay.hover(null) }, iconOf(p, me.comp), me.name); }));
  const fade = () => { el.classList.toggle("more", el.scrollLeft > 2); el.classList.toggle("rest", el.scrollLeft + el.clientWidth < el.scrollWidth - 2); };
  el.addEventListener("scroll", fade);
  el.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return; e.preventDefault(); el.scrollLeft += e.deltaY; }, { passive: false });
  requestAnimationFrame(() => { el.scrollLeft = el.scrollWidth; fade(); });
  return el;
}

function identity() {
  const el = sel.el, me = nameOf(el), n = peers().length, motion = tracksFor(el).length, owner = el.dataset.twc;
  const path = [];
  for (let p = el.parentElement?.closest("[data-tw]"); p; p = p.parentElement?.closest("[data-tw]")) path.unshift(p);
  return h("section", { class: "sec id" },
    path.length > 0 && crumbs(path),
    h("div", {}, h("b", { class: me.comp ? "c" : "" }, me.name), h("p", {}, `${el.tagName.toLowerCase()}${owner && !me.comp ? ` in ${owner}` : ""}`), h("p", {}, sel.tw.split(":").slice(0, 2).join(", line "))),
    n > 1 && segmented({ label: "Apply to", get: () => sel.scope, set: setScope, options: [{ value: "all", label: `All ${n}` }, { value: "one", label: "Only this one" }] }),
    segmented({ label: "Screens", get: () => sel.screen, set: setScreen, options: [{ value: "auto", label: "Auto", title: "Colours and fonts everywhere, sizes on this screen" }, { value: "both", label: "Both" }, { value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }] }),
    picks.LIST && chatButton(),
    motion > 0 && h("button", { type: "button", class: "ghost", onclick: () => setUnfolded(true) }, `Open timeline, ${motion} ${motion === 1 ? "track" : "tracks"}`));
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
  if (k === "h" && !cmd && !e.altKey) { overlay.setBare(!overlay.isBare()); sound.play("on"); syncAll(ui.top); }
  if (e.key === "Escape" && sel.el) selectEl(sel.el.parentElement?.closest("[data-tw]"));
  if (e.key === " " && hasMotion() && !e.composedPath()[0].matches?.("button")) { e.preventDefault(); toggle(); }
}
