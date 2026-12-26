import { h, icon, section, segmented, syncAll, controlFor, focusControl } from "./ui.js";
import * as state from "./state.js";
import { frame, pages, pageNow, both, baseOf, only, isSingle, SIZES } from "./frame.js";
import { mountBoard, closeWidth } from "./board.js";
import { mountBrowser } from "./browser.js";
import { sel, onSelect, beforeSelect, selectEl, toggleEl, reselect, addEl, chosen, isMany, peers, setScope, setScreen, screenFor, same, twin, carry } from "./target.js";
import { paint } from "./preview.js";
import { overlay } from "./overlay.js";
import { typePanel } from "./panels/type.js";
import { positionPanel } from "./panels/position.js";
import { mountMove, startAll, shiftAll } from "./place.js";
import * as canvas from "./canvas.js";
import * as compare from "./compare.js";
import { mountZoom, zoomIn, refit, zoomOut, zoomBetween, usual, slide, isUsual, isActual, actual, freeze, showMeter, setShown } from "./zoom.js";
import { closeTint } from "./picker.js";
import { spacingPanel, linkFor } from "./panels/spacing.js";
import { layoutPanel, layoutKind } from "./panels/layout.js";
import { lookPanel } from "./panels/look.js";
import { changesPanel } from "./panels/changes.js";
import { historyPanel, mountHistory, refresh, isAsking, CLOCK } from "./panels/history.js";
import { layersPanel, componentsPanel, pointAt, has } from "./panels/layers.js";
import { motionControl, mountTimeline, timelineEdge, renderTimeline, setUnfolded, hasMotion, tracksFor, stop, toggle } from "./timeline.js";
import { engines } from "./engines/index.js";
import { apply, copyPrompt, mountApply, unsent, isAlert, ALERT } from "./apply.js";
import { setToastHost, toast } from "./toast.js";
import { mountPeek, hidePeek, preparePeek } from "./peek.js";
import { mountResize } from "./resize.js";
import { mountMap, drawMap } from "./map.js";
import { mountHand, press, release, isHand } from "./hand.js";
import { write, finish, hasWords, isWriting, isInText } from "./text.js";
import { mountLink, tell, hush, padAt, light } from "./link.js";
import * as sound from "./sound.js";
import * as picks from "./picks.js";
import { mountTray } from "./tray.js";
import { CSS_TEXT, FONT } from "./style.js";

let host, root, shell, ui = {}, listing = "", mode = "use", shown = null, sig = "", ro, href = "", wired = false;
const EDIT = "facet:open", EVERY = "facet:every", KIT = "facet:components";
const keep = (key, on) => { try { localStorage.setItem(key, on ? "1" : ""); } catch {} };
let passing = false, pressed = false, late = false; // the ` key is held and turns the mode around; a mouse button is down; the key was let go while it was
const using = () => (mode === "use") !== passing;
let listed = null; // the selection the list was last scrolled to
let every = false, kit = false; // the list of all layers; the list of components
try { every = localStorage.getItem(EVERY) === "1"; kit = localStorage.getItem(KIT) === "1"; } catch {}

/** The top bar is there as long as FACET is part of the site, the rest comes with the pencil. screen: "desktop" or "mobile" for a site that has only that one; design: false when it has no page with a design system. */
export function start({ screen, design = true } = {}) {
  has.design = design;
  if (innerWidth < 640) return () => {}; // a real phone, or a very narrow window, shows the site itself
  if (screen) only(screen);
  try { mode = sessionStorage.getItem(EDIT) ? "edit" : "use"; } catch {}
  host = document.createElement("div");
  host.id = "facet-root";
  document.body.append(host);
  root = host.attachShadow({ mode: "open" });
  if (!document.getElementById(FONT.id)) document.head.append(h("link", { rel: "stylesheet", ...FONT }));
  root.append(h("style", {}, CSS_TEXT));
  window.addEventListener("keydown", history, true);
  window.addEventListener("keydown", keys);
  window.addEventListener("keyup", letGo); window.addEventListener("blur", lost);
  const deaf = listenPeek(window);
  open();
  return () => { close(); deaf(); window.removeEventListener("keydown", history, true); window.removeEventListener("keydown", keys); window.removeEventListener("keyup", letGo); window.removeEventListener("blur", lost); host.remove(); };
}

function open() {
  if (shell) return;
  document.documentElement.style.overflow = "hidden";
  state.restore();
  picks.restore();
  // While the site is used the panels are out of view, so a button for one of them starts editing with that panel open.
  const panel = (is, set) => () => { if (mode === "edit") return set(!is()); setMode("edit"); if (!is()) set(true); };
  const count = h("button", { type: "button", class: "count", "aria-controls": "facet-changes", onclick: panel(() => listing === "changes", (on) => setListing(on && "changes")) });
  count.sync = () => {
    const n = state.all().length, wait = unsent().length;
    const alert = isAlert();
    count.replaceChildren(...(alert ? [icon(ALERT)] : []), n ? `${n} ${n === 1 ? "change" : "changes"}` : alert ? "Claude waits" : "No changes");
    count.title = `${listing === "changes" ? "Close" : "Open"} the list of changes${alert ? ". Claude Code waits for you" : n && !wait ? ". Claude already has them" : ""}`;
    count.classList.toggle("some", n > 0); count.classList.toggle("alert", alert); count.setAttribute("aria-expanded", String(listing === "changes"));
  };
  const square = (label, d, onclick) => h("button", { type: "button", class: "square", title: label, "aria-label": label, onclick }, icon(d));
  const undo = square("Undo, Cmd+Z", "M3.5 6.5h6a3 3 0 0 1 0 6H6M6 3.5l-3 3 3 3", state.undo), redo = square("Redo, Cmd+Shift+Z", "M12.5 6.5h-6a3 3 0 0 0 0 6H10M10 3.5l3 3-3 3", state.redo);
  undo.sync = () => { undo.disabled = !state.canUndo(); redo.disabled = !state.canRedo(); };
  const past = square("History", CLOCK, panel(() => listing === "history", (on) => setListing(on && "history")));
  past.sync = () => { past.title = isAsking() ? "History. It waits for your choice" : "History: every Apply is a step you can go back to"; past.setAttribute("aria-pressed", String(listing === "history")); };
  const noise = square("Sounds", "M2.5 6.2v3.6h2.3L8 12.5v-9L4.8 6.2zM10.5 6a2.8 2.8 0 0 1 0 4M12.3 4.2a5.4 5.4 0 0 1 0 7.6", () => { sound.setOn(!sound.isOn()); noise.sync(); });
  const frames = square("Frames on the page, H", "M4 4h8v8H4zM2.5 2.5h3v3h-3zM10.5 2.5h3v3h-3zM2.5 10.5h3v3h-3zM10.5 10.5h3v3h-3z", () => { overlay.setBare(!overlay.isBare()); frames.sync(); });
  frames.sync = () => { frames.disabled = using(); frames.setAttribute("aria-pressed", String(!using() && !overlay.isBare())); };
  // Three sizes to go to, each written as the size it gives. The one you are at is lit.
  const sizes = VIEWS.map((v, i) => h("button", { type: "button", class: "square to", onclick: () => goSize(i) }));
  ui.sizes = h("div", { class: "set joined", role: "group", "aria-label": "Size of the page" }, sizes);
  ui.sizes.sync = () => { if (!shell) return; const at = whichView(); sizes.forEach((b, i) => { const n = `${Math.round(VIEWS[i].scale() * 100)}%`; b.textContent = n; b.title = `${VIEWS[i].name}, ${i + 1}`; b.setAttribute("aria-label", `${n}, ${VIEWS[i].name}`); b.setAttribute("aria-pressed", String(i === at)); }); };
  const free = h("button", { type: "button", class: "square to", title: "Canvas, a trial: drag anything anywhere and pull its edges, nothing around it moves. A quick drag sticks to what is around, a very slow one goes px by px. After Apply Claude rebuilds the layout from it", onclick: () => { canvas.setCanvas(!canvas.isCanvas()); if (isMany()) setScope(sel.scope); else if (sel.el) selectEl(sel.el); free.sync(); } }, "Canvas");
  free.sync = () => { free.disabled = using(); free.setAttribute("aria-pressed", String(!using() && canvas.isCanvas())); shell?.classList.toggle("canvas", canvas.isCanvas()); };
  // After Apply from the canvas: is everything where it was put?
  const check = h("button", { type: "button", class: "ghost check", onclick: () => { if (using()) setMode("edit"); compare.show(!compare.isShown()); check.sync(); } });
  check.sync = () => { const n = compare.missed(); check.hidden = !compare.has(); check.textContent = n ? `${n} off` : "In place"; check.title = n ? "Not everything landed where you put it on the canvas. Click to show or hide by how much" : "All that you moved on the canvas landed where you put it. Click to show or hide it"; check.setAttribute("aria-pressed", String(compare.isShown())); };
  noise.sync = () => noise.setAttribute("aria-pressed", String(sound.isOn()));

  const pencil = square("", "M3.5 12.5V10l7-7L13 5.5l-7 7zM9 4.5 11.5 7", () => setMode(mode === "edit" ? "use" : "edit"));
  pencil.sync = () => { const name = mode === "edit" ? "Editing. Click or press ` to use the site, or hold ` for a moment of it" : "Using the site. Click or press ` to edit, or hold ` for a moment of it"; pencil.title = name; pencil.setAttribute("aria-label", "Edit"); pencil.setAttribute("aria-pressed", String(!using())); };

  const kits = square("Components", "M8 2.5 13.5 8 8 13.5 2.5 8z", panel(() => kit, setKit)), layers = square("", "M8 2.5 14 6 8 9.5 2 6zM2.5 9 8 12.5 13.5 9", panel(() => every, setEvery));
  kits.sync = () => kits.setAttribute("aria-pressed", String(kit));
  layers.sync = () => { layers.title = every ? "Hide the layers of the page" : "Show the layers of the page"; layers.setAttribute("aria-label", "All layers"); layers.setAttribute("aria-pressed", String(every)); };

  ui.top = h("header", { class: "top" },
    h("div", { class: "set" }, kits, layers), h("div", { class: "set" }, pencil, frames), ui.sizes, h("div", { class: "set" }, free), h("div", { class: "grow" }),
    !isSingle() && segmented({ label: "Screen", get: () => frame.mode, set: setSize, options: [{ value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }] }),
    h("div", { class: "grow" }), h("div", { class: "set" }, undo, redo, past), check, count);
  ui.left = h("aside", { class: "left", onpointerleave: hidePeek });
  ui.path = h("aside", { class: "path", "aria-label": "Path of the current layer", hidden: true, onpointerenter: () => clearTimeout(pathTimer), onpointerleave: () => { hidePeek(); leavePath(); } });
  ui.kit = h("aside", { class: "kit", "aria-label": "Components", hidden: true, onpointerleave: hidePeek });
  ui.layer = h("div", { class: "layer" });
  ui.card = h("div", { class: "card", hidden: true, "aria-live": "polite" });
  // The second page waits for the first one, so that the server does not build both at once.
  for (const p of pages) p.el = h("iframe", { title: `Your site, ${p.mode}`, ...(p === pageNow() && { src: location.href }) });
  ui.tray = h("div", { class: "tray", hidden: true, role: "region", "aria-label": "Picked elements" });
  ui.stage = h("main", { class: "stage" }, pages.map((p) => p.el), ui.layer, ui.tray);
  ui.bottom = h("section", { class: "bottom", "aria-label": "Timeline" });
  ui.right = h("aside", { class: "right" });
  const send = h("button", { type: "button", class: "primary", onclick: apply }), copy = h("button", { type: "button", class: "ghost", onclick: copyPrompt }, "Copy prompt");
  send.sync = () => { const n = state.all().length, wait = unsent().length; send.textContent = n && !wait ? "Sent" : wait < n ? `Apply ${wait} new` : "Apply"; send.disabled = !wait; copy.disabled = !n; };
  ui.sending = h("div", { class: "tabs send" }, ui.card, h("div", { class: "pair" }, send, copy));
  ui.changes = h("aside", { class: "changes", id: "facet-changes", "aria-label": "Changes", hidden: true }, ui.sending, ui.edits = h("div", { class: "editlist" }));
  shell = h("div", { class: `look shell${using() ? " away" : ""}` }, ui.top, ui.kit, ui.left, ui.stage, ui.right, ui.changes, ui.path, ui.bottom);
  root.append(shell);
  mountPeek(shell);
  mountResize(shell);
  mountMap(ui.stage);
  mountZoom(ui.stage, room, () => ui.sizes.sync(), () => sel.el);
  mountBrowser();
  const redraw = () => { preparePeek(); drawMap(); drawRight(); renderTimeline(); syncAll(ui.top); };
  mountBoard(ui.stage, { show: setSize, changed: () => { refit(); redraw(); }, shown: (m, view) => { setShown(m, view); redraw(); } });
  shell.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.matches(".primary, .layers button, .compitem button, .complist .lrow, .tw, .twist, .srow")) sound.play(b.hasAttribute("aria-pressed") ? "on" : "press"); });
  // The Next.js badge would sit on top of the layers. It stays visible inside the site.
  document.head.append(h("style", { id: "facet-hide-badge" }, "nextjs-portal{display:none}"));

  setToastHost(ui.stage);
  mountTimeline(ui.bottom, noise); noise.sync(); shell.append(timelineEdge());
  mountApply(ui.card, () => reload());
  mountHistory(() => { if (shell) { if (listing === "history") drawChanges(); syncAll(ui.top); } }, () => reload());
  for (const p of pages) p.el.addEventListener("load", () => attach(p));
  ro = new ResizeObserver(resize); ro.observe(ui.stage);
  overlay.mount(ui.layer);
  mountHand(ui.stage, () => { if (hasMotion()) toggle(); });
  shell.addEventListener("pointerdown", (e) => { mouse = true; finish(); if (!e.target.closest(".size")) closeWidth(); }, true);
  mountTray(ui.tray);
  mountLink(ui.right, overlay.hint);
  if (!wired) {
    wired = true;
    state.subscribe(changed);
    picks.subscribe(() => { if (shell) { syncAll(ui.top); syncAll(ui.right); } });
    beforeSelect(() => { finish(); root.activeElement?.blur?.(); });
    onSelect(() => { if (shell) { if (sel.el !== shown) sound.play("select"); overlay.hint(null); drawMap(); drawRight(); drawLeft(); renderTimeline(); } });
    // A question must not wait behind a closed list.
    document.addEventListener("facet:ask", () => { if (shell && mode === "edit" && listing !== "changes") setListing("changes"); });
    document.addEventListener("facet:sync", () => { if (shell) { syncAll(ui.top); syncAll(ui.right); syncAll(ui.changes); } });
    document.addEventListener("facet:writing", (e) => { if (shell) { shell.classList.toggle("writing", e.detail); if (!e.detail) changed(); } });
    document.addEventListener("facet:sent", () => sound.play("sent"));
    document.addEventListener("facet:done", () => sound.play("done"));
    document.addEventListener("facet:layers", () => shell && drawLeft());
  }
  setListing(listing); drawLeft(); drawRight(); clear();
}
function close() {
  if (!shell) return;
  stop(); closeTint(); hidePeek(); ro?.disconnect(); for (const p of pages) p.mo?.disconnect();
  selectEl(null); shell.remove(); shell = null; for (const p of pages) p.ready = p.settled = false; href = "";
  document.documentElement.style.overflow = "";
  document.getElementById("facet-hide-badge")?.remove();
}
const resize = () => { if (shell) { refit(); renderTimeline(); syncAll(ui.top); } };
/** Make the other page the current one, where it stands. along: the same element is selected there. */
function activate(m, along = true) {
  if (frame.mode === m) return;
  stop(); closeTint(); closeWidth(); finish(); hidePeek(); overlay.hover(null);
  root.activeElement?.blur?.(); // a half-typed value still belongs to the page it was typed for
  if (!along) selectEl(null);
  frame.mode = m;
  if (sel.screen === "desktop" || sel.screen === "mobile") sel.screen = m;
  if (along) carry();
  drawLeft(); drawRight(); drawMap(); preparePeek(); renderTimeline(); syncAll(ui.top);
}
/** Go to one of the two pages. */
function setSize(m) { stop(); activate(m); slide(...room()); }
/** While the site is used, the panels are out of the way. Nothing else changes, so all is as it was when they are back. */
function clear() {
  if (!shell) return;
  const away = using();
  shell.style.setProperty("--below", `${ui.bottom.offsetHeight}px`); // the page takes the place of the timeline too
  shell.classList.toggle("away", away);
  for (const n of [ui.kit, ui.left, ui.right, ui.changes, ui.bottom]) n.inert = away && !passing;
  if (away) { finish(); showPath(false); overlay.hint(null); hush("page"); overlay.hover(null); pointAt(null); hidePeek(); }
  syncAll(ui.top);
}
/** The ` key turns the pencil around while it is held: from editing to the site, or from the site to editing. */
function pass(on) {
  if (!on && pressed) { late = true; return; } // the click that is under way still belongs to it
  late = false;
  if (on === passing) return;
  passing = on; clear();
}
/** The key left of 1, or left of Z on some keyboards, whatever the layout writes with it. */
const isPeek = (e) => (e.code === "Backquote" || e.code === "IntlBackslash" || e.key === "`") && !e.metaKey && !e.ctrlKey && !e.altKey;
const TAP = 250; // ms. Shorter is a press, which stays; longer is only for as long as it is held
let since = 0; // when the key went down, 0 after the page was used with it
function listenPeek(win) {
  const typing = (e) => e.composedPath()[0].matches?.("input, textarea, select, [contenteditable], [contenteditable] *");
  const down = (e) => {
    if (!shell || !isPeek(e) || typing(e)) return;
    e.preventDefault(); e.stopPropagation();
    if (e.repeat || pressed || state.isHeld()) return;
    since = passing ? 0 : performance.now(); // it was lost while a page loaded: this press only brings things back
    pass(true);
  };
  const up = (e) => {
    if (!passing || !(isPeek(e) || e.key === "`" || e.code === "Backquote")) return;
    const tap = since && performance.now() - since < TAP;
    since = 0;
    if (tap && !pressed) { passing = false; setMode(mode === "edit" ? "use" : "edit"); } else pass(false);
  };
  const press = () => { since = 0; };
  const all = { keydown: down, keyup: up, pointerdown: press };
  for (const t in all) win.addEventListener(t, all[t], true);
  return () => { for (const t in all) win.removeEventListener(t, all[t], true); };
}
function setMode(m) { stop(); mode = m; try { if (m === "edit") sessionStorage.setItem(EDIT, "1"); else sessionStorage.removeItem(EDIT); } catch {} clear(); }
/** The address bar and the other page follow the current page, so that a reload stays there. Next.js wraps history on the window and would try to go there itself. */
function follow() {
  const to = frame.win.location;
  if (to.origin !== location.origin) return;
  state.place.page = to.pathname;
  if (to.href !== location.href) History.prototype.replaceState.call(window.history, window.history.state, "", to.href);
  if (to.href === href) return;
  href = to.href;
  for (const p of pages) if (p !== pageNow() && p.win && p.win.location.href !== href) p.win.location.replace(href);
}
function reload() { stop(); finish(); selectEl(null); for (const p of pages) if (p.ready) { p.scrollTo = p.win.scrollY; p.win.location.reload(); } }

function attach(p) {
  if (!shell || p.el.contentWindow.location.href === "about:blank") return;
  p.win = p.el.contentWindow; p.doc = p.el.contentDocument; p.ready = true; p.settled = false; // React compares attributes while it starts, so none are added before that
  const mine = () => p === pageNow(), d = p.doc, pick = (e) => (e.target.nodeType === 1 ? e.target : e.target.parentElement)?.closest("[data-tw]");
  if (mine()) follow();
  for (const o of pages) if (!o.el.src) o.el.src = p.win.location.href;
  const block = (e) => { if (isInText(e.target)) return e.stopPropagation(); if (!using()) { e.preventDefault(); e.stopPropagation(); } }; // the text that is open gets its clicks, for the cursor
  const point = (el) => { if (isHand() || isWriting()) el = null; else if (canvas.isMoving()) el = canvas.landing(sel.el, chosen()); overlay.hover(el); if (!state.isHeld()) pointAt(el && twin(el)); };
  d.addEventListener("mousemove", (e) => { if (!e.metaKey && !e.ctrlKey) showMeter(false); }, true); // the key was let go in another window
  d.addEventListener("mousemove", (e) => {
    const el = using() || isWriting() ? null : pick(e), prop = el && !isHand() && !state.isHeld() && padAt(el, e.clientX, e.clientY);
    point(el);
    if (prop) tell("page", el, prop); else hush("page");
  }, true);
  d.documentElement.addEventListener("mouseleave", () => { point(null); hush("page"); });
  zoomIn(p);
  pressed = false;
  d.addEventListener("pointerdown", (e) => { if (!isInText(e.target)) finish(); pressed = true; closeWidth(); root.dispatchEvent(new Event("pointerdown")); if (using()) activate(p.mode); }, true); // open lists close when anything else is pressed
  for (const t of ["pointerup", "pointercancel"]) d.addEventListener(t, () => { pressed = false; if (late) setTimeout(() => pass(false)); }, true);
  const justMoved = mountMove(d, () => !using() && !isWriting() && !isHand(), (el, more) => { if (!mine()) activate(p.mode, more); if (more) addEl(el); else selectEl(el); });
  d.addEventListener("pointerdown", closeTint, true);
  for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "submit"]) d.addEventListener(t, block, true);
  d.addEventListener("click", (e) => {
    if (isInText(e.target)) { e.preventDefault(); return e.stopPropagation(); }
    if (using()) return;
    block(e);
    if (justMoved()) return;
    const el = pick(e);
    if (picks.LIST && e.shiftKey) return el && picks.toggle(el);
    if (e.shiftKey && !el) return; // a miss does not lose what is selected
    if (!mine()) activate(p.mode, e.shiftKey);
    if (e.shiftKey) return addEl(canvas.isCanvas() ? canvas.block(el) : el);
    if (e.detail === 2 && hasWords(el)) { // the first of the two clicks may have let go of it
      if (sel.el !== el) selectEl(el);
      if (write(el, { x: e.clientX, y: e.clientY })) return;
    }
    toggleEl(el);
  }, true);
  p.win.addEventListener("keydown", history, true);
  p.win.addEventListener("keydown", keys);
  p.win.addEventListener("keyup", letGo);
  listenPeek(p.win);
  p.mo?.disconnect();
  let t;
  p.mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => {
    if (!shell || p.doc !== d) return;
    freeze(p); paint(); sync();
    if (mine()) { follow(); reselect(); drawLeft(); }
    compare.look(); syncAll(ui.top);
  }, 200); });
  p.mo.observe(d.body, { childList: true, subtree: true });
  // Wait for hydration, then drop edits that no longer point at the same element. A page that draws itself for longer says so with data-facet-wait.
  setTimeout(function settle() {
    if (!shell || p.doc !== d) return;
    if (d.documentElement.hasAttribute("data-facet-wait")) return setTimeout(settle, 100);
    p.settled = true;
    // An element may be on one of the two pages only. Edits of other pages of the site wait until their page is open again.
    if (pages.every((o) => o.settled)) state.prune((e) => (e.page && e.page !== state.place.page) || pages.some((o) => same(e.tw, o.doc).some((el) => (el.getAttribute("class") || "") === e.className)));
    if (p.scrollTo != null) { p.win.scrollTo(0, p.scrollTo); p.scrollTo = null; }
    compare.look(); changed(); drawLeft();
  }, 400);
  refit(); paint(); if (mine()) drawLeft();
}
const sync = () => both(() => engines.forEach((e) => e.sync()));

function changed() {
  if (!shell) return;
  paint(); sync();
  preparePeek(); drawMap();
  syncAll(ui.top); syncAll(ui.left); syncAll(ui.path);
  if (listing) drawChanges();
  if (signature() !== sig) drawRight(); else syncAll(ui.right);
  renderTimeline();
}
const signature = () => (sel.el?.isConnected ? [sel.tw, sel.index, sel.scope, frame.mode, layoutKind(), tracksFor(sel.el).length, ...(isMany() ? chosen().map((el) => el.dataset.tw + same(el.dataset.tw).indexOf(el)) : [])].join("|") : "");

/** The room on both sides for the panels, also for the settings that wait for a selection. */
const room = () => { const w = (side) => parseFloat(shell.style.getPropertyValue(`--${side}`)) || 0; return [w("left") * (kit + every), w("right") * (listing ? 2 : 1)]; };
/** The sizes in the top bar, also on the keys 1, 2 and 3. */
const own = () => baseOf(ui.stage, frame.mode), near = (scale) => !isUsual() && Math.abs(frame.scale / scale - 1) < 0.004;
const VIEWS = [
  { name: "Fit the page between the panels", scale: () => own() * zoomBetween(...room()), is() { return near(this.scale()); }, go: () => zoomOut(...room()) },
  { name: "Fit the page to the window", scale: own, is: isUsual, go: usual },
  { name: "Actual size", scale: () => 1, is: isActual, go: actual },
];
const whichView = () => VIEWS.findIndex((v) => v.is());
function goSize(i) { hidePeek(); closeTint(); VIEWS[i].go(); }
/** The list of all layers of the page. */
function setEvery(on) { every = on; keep(EVERY, on); hidePeek(); listed = null; drawLeft(); syncAll(ui.top); }
/** The components take the left edge, and the layers move right to make room for them. */
function setKit(on) { kit = on; keep(KIT, on); hidePeek(); drawLeft(); syncAll(ui.top); }
function drawKit() {
  shell.classList.toggle("kits", kit); ui.kit.hidden = !kit;
  if (!kit) return;
  const y = ui.kit.scrollTop;
  ui.kit.replaceChildren(frame.ready ? componentsPanel() : "");
  ui.kit.scrollTop = y;
}
function drawLeft() {
  const picked = !!sel.el?.isConnected;
  shell.classList.toggle("picked", picked); shell.classList.toggle("every", every);
  drawKit();
  const y = ui.left.scrollTop;
  ui.left.replaceChildren(every && frame.ready ? layersPanel("all") : "");
  ui.left.scrollTop = y;
  if (!ui.path.hidden) showPath(true);
  drawMap();
  preparePeek();
  // Only a new selection moves the list, otherwise a redraw would undo scrolling by hand.
  if (sel.el !== listed) { listed = sel.el; ui.left.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }); }
}

/** The parents of the current layer and what is inside it, next to its name in the settings. Open while the pointer is on either. */
let pathTimer = 0;
const leavePath = () => { clearTimeout(pathTimer); pathTimer = setTimeout(() => showPath(false), 220); };
function showPath(on) {
  clearTimeout(pathTimer);
  const now = ui.right.querySelector(".now");
  if (!on || !now || !sel.el?.isConnected || isMany()) { ui.path.hidden = true; ui.path.replaceChildren(); hidePeek(); return; }
  const inner = () => ui.path.querySelector(".long>.foldbox>*"), fresh = ui.path.hidden, y = ui.path.scrollTop, deep = inner()?.scrollTop || 0, at = now.getBoundingClientRect();
  ui.path.replaceChildren(layersPanel("path")); ui.path.hidden = false;
  Object.assign(ui.path.style, { right: `${innerWidth - at.left + 8}px`, top: `${at.top}px`, maxHeight: `${innerHeight - at.top - 56}px` });
  ui.path.scrollTop = y; if (inner()) inner().scrollTop = deep;
  if (fresh || sel.el !== pathOf) ui.path.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  pathOf = sel.el;
}
let pathOf = null;

/** From a line in Changes to the control that made it, set up so that a new value replaces the old one. */
function goTo(e) {
  const motion = !!e.engine;
  if (e.screen !== "both" && frame.mode !== e.screen) setSize(e.screen);
  const el = frame.ready && (same(e.tw)[e.index] || same(e.tw)[0]);
  if (!el) return toast("This element is not on the page right now.");
  if (mode !== "edit") setMode("edit");
  if (!motion && e.kind !== "text") linkFor(e);
  selectEl(el);
  sel.screen = "auto";
  if (screenFor(e.prop) !== e.screen) sel.screen = e.screen;
  setScope(e.scope);
  if (e.kind === "text") { el.scrollIntoView({ block: "center" }); return void write(el, { run: e.run }); }
  if (motion) setUnfolded(true);
  el.scrollIntoView({ block: "center" });
  // Switching the screen redraws the panel a frame later.
  setTimeout(() => { const c = shell && (motion ? motionControl(e) : controlFor(ui.right, e.prop)); if (c) focusControl(c); }, 80);
}

/** on: "changes", "history" or nothing. The list takes the right edge, and the settings move left to make room for it. */
function setListing(on) {
  listing = on || "";
  ui.changes.hidden = !on; shell.classList.toggle("listing", !!on); ui.sending.hidden = on === "history";
  ui.changes.setAttribute("aria-label", on === "history" ? "History" : "Changes");
  if (on) { ui.changes.scrollTop = 0; drawChanges(); }
  if (on === "history") refresh();
  syncAll(ui.top);
}
function drawChanges() {
  const y = ui.changes.scrollTop;
  ui.edits.replaceChildren(listing === "history" ? historyPanel() : changesPanel(goTo));
  syncAll(ui.changes); ui.changes.scrollTop = y;
}

function drawRight() {
  sig = signature();
  const y = ui.right.scrollTop;
  const body = !sel.el?.isConnected ? [h("p", { class: "empty" }, "Click anything on the page. Hold Shift to select several. Click a text twice to write in it. Drag the blue areas to change spacing, or use the fields here. To ask Claude about an element, drag its layer or its name on the page into the chat.")] : isMany() ? [several()] : [target(), positionPanel(), typePanel(), spacingPanel(), layoutPanel(), lookPanel()];
  ui.right.classList.toggle("fresh", sel.el !== shown); shown = sel.el;
  ui.right.replaceChildren(...body.filter(Boolean));
  ui.right.scrollTop = y; light();
  if (!ui.path.hidden) showPath(true);
}

/** The current layer, and below it which copies and which screens a change is for. */
function target() {
  const n = peers().length, motion = tracksFor(sel.el).length;
  const layer = h("div", { class: "nowlayer", onpointerenter: () => { clearTimeout(pathTimer); pathTimer = setTimeout(() => showPath(true), 60); }, onpointerleave: leavePath, onclick: (e) => { if (e.target.closest(".lrow")) { showPath(true); if (!e.detail) ui.path.querySelector("[aria-selected=true]")?.focus(); } } }, layersPanel("one")); // a click with the keyboard moves into the path
  return h("section", { class: "sec now" }, layer,
    (n > 1 || !isSingle()) && h("h4", {}, "Apply changes to"),
    n > 1 && segmented({ label: "Copies", get: () => sel.scope, set: setScope, options: [{ value: "all", label: `All ${n}` }, { value: "one", label: "Only this one" }] }),
    screens(),
    picks.LIST && chatButton(),
    motion > 0 && h("button", { type: "button", class: "ghost", onclick: () => setUnfolded(true) }, `Open timeline, ${motion} ${motion === 1 ? "track" : "tracks"}`));
}
const screens = () => !isSingle() && segmented({ label: "Screens", get: () => sel.screen, set: aimAt, options: [{ value: "auto", label: "Auto", title: "Colours and fonts everywhere, sizes on this screen" }, { value: "both", label: "Both" }, { value: "desktop", label: "Desktop" }, { value: "mobile", label: "Mobile" }] });
/** Several elements are selected: only what they are and which screens a change is for. */
const several = () => h("section", { class: "sec now" }, h("h4", { title: "Shift+click adds an element or takes it out" }, `${chosen().length} selected`), layersPanel("many"), !isSingle() && h("h4", {}, "Apply changes to"), screens());
/** Changes for one screen only are made on its page, so that the values and the frame are the ones that change. */
function aimAt(screen) {
  if (screen === "desktop" || screen === "mobile") {
    activate(screen);
    if (Math.min(ui.stage.clientWidth, frame.x + SIZES[screen] * frame.scale) - Math.max(0, frame.x) < 120) slide(...room());
  }
  setScreen(screen);
  canvas.setAim(screen === "both");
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
  if (field.isContentEditable) return; // so has text on the page
  if (words && field.value) return; // text being written has its own undo
  e.preventDefault(); e.stopPropagation();
  if (state.isHeld()) return;
  if (field.pending?.()) return field.redraw(); // first drop what was typed but not saved
  if (e.shiftKey) state.redo(); else state.undo();
  if (field.isConnected) field.redraw?.();
}

let told = false; // about the arrows without the canvas, once is enough
let mouse = false; // the last thing done was with the mouse, so a button that still has the focus does not wait for Space
const isCmd = (e) => e.key === "Meta" || e.key === "Control";
const letGo = (e) => { if (e.key === " ") release(); if (isCmd(e)) showMeter(false); };
const lost = () => setTimeout(() => { if (!document.hasFocus()) { release(); showMeter(false); pass(false); } }); // the focus may also have gone into the site
function keys(e) {
  if (e.key === "Tab") mouse = false;
  const typing = /INPUT|TEXTAREA|SELECT/.test(e.composedPath?.()[0]?.tagName || ""), cmd = e.metaKey || e.ctrlKey, k = letter(e);
  if (isCmd(e)) {
    showMeter(true);
    const b = root.activeElement;
    if (mouse && b?.matches("button") && (ui.top?.contains(b) || ui.bottom?.contains(b))) b.blur(); // a clicked button would get a focus ring now
  }
  if (cmd && k === "e") { e.preventDefault(); if (shell) setMode(mode === "edit" ? "use" : "edit"); return; }
  if (!shell || typing || mode === "use") return;
  if (k === "h" && !cmd && !e.altKey) { overlay.setBare(!overlay.isBare()); sound.play("on"); syncAll(ui.top); }
  if (/^[123]$/.test(e.key) && !cmd && !e.altKey && !e.repeat) goSize(e.key - 1);
  // A layer or a button that was clicked keeps the focus, but the arrows are for the element. Reached with Tab, it keeps them.
  if (/^Arrow/.test(e.key) && !cmd && !e.altKey && sel.el && (!root.activeElement || mouse)) {
    const list = startAll(), n = e.shiftKey ? 10 : 1;
    if (!list.length && !told) { told = true; toast("Switch on Canvas in the top bar to move this with the arrows."); }
    if (list.length) { root.activeElement?.blur(); e.preventDefault(); shiftAll(list, { ArrowLeft: -n, ArrowRight: n }[e.key] || 0, { ArrowUp: -n, ArrowDown: n }[e.key] || 0); }
  }
  if (e.key === "Escape" && sel.el) selectEl(isMany() ? null : sel.el.parentElement?.closest("[data-tw]"));
  if (e.key === " " && !cmd && !e.altKey) {
    const b = e.composedPath()[0].closest?.("button");
    if (b?.getRootNode() === root && !mouse) return; // reached with the keyboard: Space presses it
    b?.blur(); overlay.hover(null); press(e);
  }
}
