import { edits, h, section, numberField, segmented, select, icon } from "../ui.js";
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
    edits(weightSelect(), "font-weight"),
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
function weightSelect() {
  const s = select({ label: "Font weight", options: [], get: () => "", set: (v) => setStyle({ "font-weight": v }) });
  let shown = "";
  s.sync = () => {
    const now = px("font-weight"), has = weightsOf(sel.el), all = [...new Set([...has, now])].sort((a, b) => a - b), sig = `${has}|${all}`;
    if (sig !== shown) { shown = sig; s.replaceChildren(...all.map((w) => h("option", { value: w }, has.includes(w) ? `${WEIGHTS[w]} ${w}` : `${WEIGHTS[w] || "Custom"} ${w}, not in this font`))); }
    s.value = String(now);
  };
  s.sync();
  return s;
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
  root.querySelector(".shell").append(pop);
  draw(); search.focus();
  root.addEventListener("pointerdown", outside, true);
}
