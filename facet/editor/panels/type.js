import { edits, h, section, numberField, segmented, icon } from "../ui.js";
import { sel, setStyle, styleOf, px, makeEdit } from "../target.js";
import { hover } from "../preview.js";
import { FONTS, WEIGHTS, weightsOf, loadInSite, loadSample, siteFonts, stackOf } from "../fonts.js";
import * as state from "../state.js";
import { toast } from "../toast.js";

const family = () => styleOf().fontFamily.split(",")[0].replace(/["']/g, "").trim();
const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());

export function typePanel() {
  if (!hasText(sel.el) && !sel.el.querySelector("[data-tw]")) return null;
  const name = h("span");
  const btn = h("button", { type: "button", class: "picker", onclick: () => openPicker(btn) }, name, icon("M4 6.5 8 10.5 12 6.5"));
  btn.sync = () => { name.textContent = family(); btn.style.fontFamily = styleOf().fontFamily; };
  btn.sync();
  edits(btn, "font-family");
  const size = () => px("font-size");
  const lead = () => { const v = styleOf().lineHeight; return v === "normal" ? 1.2 : parseFloat(v) / size(); };
  const track = () => { const v = styleOf().letterSpacing; return v === "normal" ? 0 : (parseFloat(v) / size()) * 100; };
  const ratio = (n) => String(Math.round(n * 1000) / 1000);
  return section("Typography", btn,
    edits(weightPicker(), "font-weight"),
    edits(numberField({ label: "Size", get: size, set: (v) => {
      // Keep line height proportional, the way Figma does with percentages.
      const l = lead(); setStyle({ "font-size": `${v}px`, "line-height": ratio(l) }, { "line-height": ratio(l) }); }, min: 6, range: [0, 160] }), "font-size"),
    edits(numberField({ label: "Line", title: "Line height", get: lead, set: (v) => setStyle({ "line-height": v }, { "line-height": ratio(lead()) }), step: 0.05, min: 0.6, max: 4, range: [0.6, 2.4] }), "line-height"),
    edits(numberField({ label: "Letter", title: "Letter spacing", get: track, set: (v) => setStyle({ "letter-spacing": `${Math.round(v * 100) / 10000}em` }, { "letter-spacing": `${Math.round(track() * 100) / 10000}em` }), step: 0.5, unit: "%", min: -20, max: 100, range: [-15, 15] }), "letter-spacing"),
    edits(segmented({ label: "Text align", get: () => ({ start: "left", end: "right" })[styleOf().textAlign] || styleOf().textAlign, set: (v) => setStyle({ "text-align": v }), options: [
      { value: "left", title: "Align left", icon: icon("M3 5h10M3 8h6M3 11h8") },
      { value: "center", title: "Align centre", icon: icon("M3 5h10M5 8h6M4 11h8") },
      { value: "right", title: "Align right", icon: icon("M3 5h10M7 8h6M5 11h8") }] }), "text-align"));
}

/** Only the weights the current font has. One that it lacks is still shown when it is set, and marked. */
function weightPicker() {
  const name = h("span"), b = h("button", { type: "button", class: "picker weight", "aria-haspopup": "listbox", "aria-label": "Font weight", onclick: () => openWeights(b), onkeydown: (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); openWeights(b); } } }, name, icon("M4 6.5 8 10.5 12 6.5"));
  b.sync = () => { const w = px("font-weight"); name.textContent = weightName(w); Object.assign(name.style, { fontFamily: styleOf().fontFamily, fontWeight: w }); };
  b.sync();
  return b;
}
const weightName = (w) => `${WEIGHTS[w] || "Custom"} ${w}`;

/** Every weight written in the font itself. Pointing at one shows it on the page. */
function openWeights(anchor) {
  const root = anchor.getRootNode(), was = root.querySelector(".pop");
  was?.remove();
  if (was?.anchor === anchor) return;
  const el = sel.el, now = px("font-weight"), has = weightsOf(el), all = [...new Set([...has, now])].sort((a, b) => a - b);
  const close = () => { hover(null); pop.remove(); root.removeEventListener("pointerdown", outside, true); };
  const outside = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) close(); };
  const show = (w) => hover(w === now ? null : makeEdit(el, "font-weight", w));
  const choose = (w) => { close(); if (w !== now) setStyle({ "font-weight": w }, {}, el); anchor.focus(); };
  const items = all.map((w) => h("button", { type: "button", role: "option", tabindex: "-1", "aria-selected": String(w === now), style: { fontFamily: styleOf().fontFamily, fontWeight: w }, onpointerenter: (e) => { e.currentTarget.focus(); show(w); }, onfocus: () => show(w), onclick: () => choose(w) }, weightName(w), !has.includes(w) && h("small", {}, "not in this font")));
  const pop = h("div", { class: "pop weights", role: "listbox", "aria-label": "Font weight", onkeydown: (e) => {
    e.stopPropagation();
    const at = items.indexOf(root.activeElement), to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to != null) { e.preventDefault(); items[Math.max(0, Math.min(items.length - 1, to))].focus(); }
    if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); close(); anchor.focus(); }
  } }, items);
  pop.anchor = anchor;
  root.querySelector(".look").append(pop);
  const r = anchor.getBoundingClientRect(), below = r.bottom + 4 + pop.offsetHeight < innerHeight - 8;
  Object.assign(pop.style, { left: `${r.left}px`, width: `${r.width}px`, top: `${below ? r.bottom + 4 : Math.max(8, r.top - 4 - pop.offsetHeight)}px` });
  items[all.indexOf(now)].focus();
  root.addEventListener("pointerdown", outside, true);
}

function openPicker(anchor) {
  const root = anchor.getRootNode();
  root.querySelector(".pop")?.remove();
  const started = sel.el, all = [...siteFonts(), ...FONTS];
  let items = [], active = -1;
  const search = h("input", { class: "search", placeholder: "Search or type any Google font", spellcheck: "false" });
  const list = h("div", { class: "fonts", role: "listbox" });
  const pop = h("div", { class: "pop" }, search, list);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { loadSample(e.target.font); io.unobserve(e.target); } }), { root: list });

  const preview = async (f) => { hover(makeEdit(started, "font-family", stackOf(f))); await loadInSite(f); };
  const close = () => { hover(null); io.disconnect(); pop.remove(); root.removeEventListener("pointerdown", outside, true); };
  const outside = (e) => { if (!pop.contains(e.target)) close(); };
  const choose = async (f) => {
    const edit = makeEdit(started, "font-family", stackOf(f), undefined, f.site ? {} : { googleFont: f.name });
    close(); state.put(edit);
    const ok = await loadInSite(f);
    document.dispatchEvent(new Event("facet:sync")); // the weights are known only now
    if (!ok) toast(`Could not load ${f.name} from Google Fonts. Check the name or your connection.`);
  };
  const mark = (i) => { active = i; items.forEach((n, k) => n.setAttribute("aria-selected", String(k === i))); items[i]?.scrollIntoView({ block: "nearest" }); if (items[i]) preview(items[i].font); };
  const draw = () => {
    const q = search.value.trim().toLowerCase(), hits = all.filter((f) => f.name.toLowerCase().includes(q));
    if (q && !hits.some((f) => f.name.toLowerCase() === q)) hits.push({ name: search.value.trim(), group: "Google Fonts", custom: true });
    let group = ""; items = []; list.replaceChildren();
    for (const f of hits) {
      if (f.group !== group) list.append(h("div", { class: "group" }, (group = f.group)));
      const it = h("button", { type: "button", role: "option", style: { fontFamily: stackOf(f) }, onpointerenter: () => preview(f), onclick: () => choose(f) }, f.name);
      it.font = f; items.push(it); list.append(it); io.observe(it);
    }
    active = -1;
  };
  search.addEventListener("input", draw);
  search.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "ArrowDown") { e.preventDefault(); mark(Math.min(items.length - 1, active + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); mark(Math.max(0, active - 1)); }
    if (e.key === "Enter") choose((items[active] || items[0]).font);
    if (e.key === "Escape") close();
  });
  const r = anchor.getBoundingClientRect();
  Object.assign(pop.style, { right: `${innerWidth - r.left + 12}px`, top: `${Math.min(r.top, innerHeight - 440)}px` });
  root.querySelector(".look").append(pop);
  draw(); search.focus();
  root.addEventListener("pointerdown", outside, true);
}
