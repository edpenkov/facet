// A small picture of an element next to its name in the lists of layers and components.
// It is a still copy of the page in an iframe of its own, scrolled and scaled to the element. So fonts, media queries
// and edits that are not applied yet look the same as on the site, and showing it takes no time: the copy is made
// ahead, whenever the page or the edits have changed.
import { h } from "./ui.js";
import { frame } from "./frame.js";
import { nameOf } from "./names.js";

const MAX = { w: 340, h: 240 }, READ = 13, SETTLE = 120;
const STILL = `*,*::before,*::after{animation:none!important;transition:none!important}html{scroll-behavior:auto!important;scrollbar-width:none}
[data-peek-off]{opacity:0!important}[data-peek-on]{opacity:1!important}[data-peek-open]{display:block!important;visibility:visible!important}
[data-peek-bare]{background:none!important}html[data-peek-back=dark]{background:#1c1d1f!important}html[data-peek-back=light]{background:#fff!important}`;
const EDITS = "facet-preview", HOVER = "facet-hover"; // stylesheets with edits and with hover rules, see preview.js and engines/css.js
const GONE = "Not visible on this screen";
const MARKS = ["off", "on", "open", "bare", "back"].map((m) => `data-peek-${m}`);

let card, box, view, note, about, copies = new Map(), head = "", timer, row, live, turn = 0, ready = Promise.resolve();

export function mountPeek(shell) {
  view = h("iframe", { tabindex: "-1", "aria-hidden": "true", title: "" });
  box = h("div", { class: "peekbox" }, view); note = h("p", {}, GONE); about = h("div", { class: "about" });
  card = h("div", { class: "peek", "aria-hidden": "true" }, about, box, note);
  shell.append(card);
  copies = new Map(); head = ""; row = live = null;
}

/** Listeners for a row in a list. */
export const peekOn = (el) => ({ onpointerenter: (e) => show(el, e.currentTarget), onpointerleave: hidePeek });

export function hidePeek() { turn++; row = live = null; card?.classList.remove("on", "live"); }

/** Make a fresh copy soon. Called after every change, so that hovering has nothing to wait for. */
export function preparePeek() {
  clearTimeout(timer);
  timer = setTimeout(() => { if (view?.isConnected && frame.ready && frame.doc?.body) { ready = copyPage(); if (row) ready.then(() => { if (row) draw(row.el); if (live) live.shown = null; }); } }, SETTLE);
}

async function show(el, from) {
  const mine = ++turn;
  live = null; card.classList.remove("live");
  if (!frame.ready || !el.isConnected) return;
  if (!copies.get(el)?.isConnected) { clearTimeout(timer); await (ready = copyPage()); if (mine !== turn) return; } // the pointer has moved on
  row = { el, node: from };
  draw(el);
}

function draw(el) {
  const size = aim(el.tagName === "SOURCE" ? el.parentElement : el);
  box.classList.toggle("none", !size); note.hidden = !!size; note.textContent = GONE; // not display:none, the copy would lose its layout
  const me = nameOf(el), owner = el.dataset.twc, [file, line] = (el.dataset.tw || "").split(":");
  about.replaceChildren(h("b", { class: me.comp ? "c" : "" }, me.name), h("span", {}, `${el.tagName.toLowerCase()}${owner && !me.comp ? ` in ${owner}` : ""}`), file && h("span", {}, `${file}, line ${line}`));
  place();
  card.classList.add("on");
}

/** The same picture, but moving: shows one track of the timeline as it plays, wherever the page is scrolled. Call it on every frame. */
export function livePeek(track, tracks) {
  if (!card || !track?.el.isConnected || !frame.ready) return hidePeek();
  if (live?.id !== track.id) { row = null; turn++; live = { id: track.id, shown: null }; }
  if (!copies.get(track.el)?.isConnected) { if (!live.wait) { live.wait = true; const mine = live; clearTimeout(timer); (ready = copyPage()).then(() => { mine.wait = false; if (live === mine) livePeek(track, tracks); }); } return; }
  // An arrow in a link says little by itself, so its link comes along.
  const box0 = track.el.getBoundingClientRect(), el = box0.width < 48 ? track.el.closest("a,button") || track.el : track.el;
  if (live.shown !== copies.get(el)) {
    live.shown = copies.get(el);
    const size = aim(el, 28);
    box.classList.toggle("none", !size); note.hidden = !!size && !track.silent;
    note.textContent = size ? "Starts from code, so there is nothing to play" : GONE;
    const edge = card.getRootNode().querySelector(".stage").getBoundingClientRect();
    card.classList.add("live", "on");
    const free = Math.max(edge.left, ...[...card.getRootNode().querySelectorAll(".left, .kit")].map((n) => n.getBoundingClientRect().right));
    card.style.left = `${free + 12}px`; card.style.top = `${edge.bottom - card.offsetHeight - 12}px`;
  }
  const doc = view.contentDocument, rules = frame.doc.getElementById(HOVER)?.textContent || "";
  if (doc.getElementById(HOVER).textContent !== rules) doc.getElementById(HOVER).textContent = rules;
  const moving = new Set(tracks.filter((t) => t.t?.targets).flatMap((t) => t.t.targets()));
  for (let n = el.parentElement; n; n = n.parentElement) copies.get(n)?.toggleAttribute("data-tw-hover", n.hasAttribute("data-tw-hover"));
  for (const n of [el, ...el.querySelectorAll("*")].slice(0, 400)) {
    const copy = copies.get(n); if (!copy?.style) continue;
    copy.toggleAttribute("data-tw-hover", n.hasAttribute("data-tw-hover"));
    const names = new Set(moving.has(n) ? [...n.style] : []);
    for (const a of n.getAnimations()) for (const k of a.effect.getKeyframes()) for (const p in k) if (!/^(offset|computedOffset|easing|composite)$/.test(p)) names.add(p === "cssFloat" ? "float" : p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));
    if (!names.size) continue;
    const now = frame.win.getComputedStyle(n);
    for (const p of names) copy.style.setProperty(p, now.getPropertyValue(p), "important");
  }
}

function place() {
  if (!row?.node.isConnected) return;
  const r = row.node.getBoundingClientRect(), list = row.node.closest(".left, .kit, .path"), edge = list.getBoundingClientRect();
  card.style.left = `${list.matches(".path") ? Math.max(8, edge.left - card.offsetWidth - 8) : edge.right + 8}px`;
  card.style.top = `${Math.max(56, Math.min(r.top, innerHeight - card.offsetHeight - 12))}px`;
}

async function copyPage() {
  const from = frame.doc;
  if (!head) { const d = view.contentDocument; d.open(); d.write("<!doctype html><html><head></head><body></body></html>"); d.close(); }
  const doc = view.contentDocument, root = doc.documentElement;
  Object.assign(view.style, { width: frame.el.style.width, height: frame.el.style.height });
  for (const a of [...root.attributes]) root.removeAttribute(a.name);
  for (const a of from.documentElement.attributes) root.setAttribute(a.name, a.value);

  // Styles written by scripts have no text, only rules.
  const styles = [...from.head.querySelectorAll('style,link[rel~="stylesheet"]')].filter((s) => s.id !== EDITS && s.id !== HOVER).map((s) => {
    const c = doc.importNode(s, true);
    if (s.tagName === "STYLE" && !s.textContent.trim() && s.sheet) c.textContent = [...s.sheet.cssRules].map((r) => r.cssText).join("\n");
    return c;
  });
  const now = styles.map((s) => s.outerHTML).join("\n");
  let loaded = [];
  if (now !== head) {
    head = now;
    loaded = styles.filter((s) => s.tagName === "LINK").map((s) => new Promise((done) => { s.onload = s.onerror = done; }));
    const still = doc.createElement("style"); still.textContent = STILL;
    const edits = doc.createElement("style"); edits.id = EDITS;
    const hover = doc.createElement("style"); hover.id = HOVER;
    doc.head.replaceChildren(...styles, edits, hover, still);
  }
  doc.getElementById(EDITS).textContent = from.getElementById(EDITS)?.textContent || "";

  const body = doc.importNode(from.body, true), a = from.body.querySelectorAll("*"), b = body.querySelectorAll("*");
  copies = new Map([...a].map((el, i) => [el, b[i]]));
  for (const [el, c] of copies) {
    if (/^(SCRIPT|NOSCRIPT|IFRAME|NEXTJS-PORTAL)$/.test(c.tagName)) c.remove();
    else if (c.tagName === "CANVAS") try { c.getContext("2d").drawImage(el, 0, 0); } catch {}
    else if (c.tagName === "IMG") { c.loading = "eager"; c.decoding = "sync"; }
    else if (c.tagName === "VIDEO") { c.autoplay = false; c.preload = "metadata"; }
  }
  doc.body.replaceWith(body);
  await Promise.race([Promise.all(loaded), new Promise((r) => setTimeout(r, 1500))]);
}

/** Show one element and nothing beside it. Returns false when it takes no space on this screen. With room, some of the background around it is shown, so that it can move. */
function aim(source, room = 0) {
  const el = copies.get(source), doc = view.contentDocument, win = view.contentWindow;
  if (!el?.isConnected) return false;
  for (const m of MARKS) doc.querySelectorAll(`[${m}]`).forEach((n) => n.removeAttribute(m));
  const css = (n) => win.getComputedStyle(n), path = [];
  for (let n = el; n && n !== doc.documentElement; n = n.parentElement) path.push(n);
  // What lies next to it or over it would only be in the way. Its parents stay, because they carry the background.
  for (const n of path.slice(0, -1)) for (const s of n.parentElement.children) if (s !== n) s.setAttribute("data-peek-off", "");
  // Blocks that wait for scrolling to appear are shown right away. Some libraries keep them at 0.001, not at 0.
  for (const n of [...path, ...el.querySelectorAll("[style*=opacity]")]) if (css(n).opacity < 0.05) n.setAttribute("data-peek-on", "");
  if (!el.getClientRects().length || css(el).visibility === "hidden") for (const n of path) if (css(n).display === "none" || css(n).visibility === "hidden") n.setAttribute("data-peek-open", "");

  for (const n of path.slice(1)) if (n.scrollWidth > n.clientWidth && /auto|scroll/.test(css(n).overflowX)) n.scrollLeft += el.getBoundingClientRect().left - n.getBoundingClientRect().left;
  win.scrollTo(0, win.scrollY + el.getBoundingClientRect().top - room);
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return false;
  contrast(el, path, css);

  // Fit it whole. Something very tall would become a thread, so it is shown from the top instead.
  const x = Math.max(0, r.left - room), y = Math.max(0, r.top - room), w = Math.min(r.right + room, win.innerWidth) - x, tall = Math.min(r.bottom + room, win.innerHeight) - y;
  if (w < 1 || tall < 1) return false;
  let k = Math.min(room ? 2 : 1, MAX.w / w, MAX.h / tall);
  if (!room && w * k < MAX.w * 0.4) k = Math.min(1, (MAX.w * 0.6) / w);
  // A paragraph is there to show its font, so a readable piece of it is better than all of it.
  if (!room && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) k = Math.max(k, Math.min(1, READ / parseFloat(css(el).fontSize)));
  Object.assign(box.style, { width: `${Math.max(1, Math.min(MAX.w, w * k))}px`, height: `${Math.max(1, Math.min(MAX.h, tall * k))}px` });
  view.style.transform = `scale(${k}) translate(${-x}px,${-y}px)`;
  return true;
}

const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
function rgba(c) { pen.clearRect(0, 0, 1, 1); pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data]; }
const light = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** White text that sits on a photo beside it would be lost on a white parent, so it gets a plain dark back. And the other way round. */
function contrast(el, path, css) {
  const walk = el.ownerDocument.createTreeWalker(el, 4, (t) => (t.data.trim() && t.parentElement.getClientRects().length ? 1 : 2));
  const text = walk.nextNode()?.parentElement || (el.closest("svg") ? el : null);
  if (!text) return;
  let back = [255, 255, 255];
  for (let n = text; n; n = n.parentElement) { const s = css(n); if (s.backgroundImage !== "none") return; const c = rgba(s.backgroundColor); if (c[3] > 127) { back = c; if (n !== el && el.contains(n)) return; break; } }
  const ink = light(rgba(css(text).color));
  if (Math.abs(ink - light(back)) > 0.2) return;
  path.slice(1).forEach((n) => n.setAttribute("data-peek-bare", ""));
  el.ownerDocument.documentElement.setAttribute("data-peek-back", ink > 0.5 ? "dark" : "light");
}
