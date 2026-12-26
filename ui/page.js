// The design system of the editor. Values come from TOKENS in style.js, everything else is taken from the editor while it runs (capture.js).
// Every element gets the line of its own rule in style.js, so FACET can edit this page like any site, and Claude Code finds the place.
import { CSS_TEXT, TOKENS } from "/ui/facet/editor/style.js";
import { SOUNDS, play } from "/ui/facet/editor/sound.js";

const FILE = "facet/editor/style.js", page = document.documentElement;
const source = (await (await fetch(`/ui/${FILE}`)).text()).split("\n");

function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v != null) k === "style" ? el.setAttribute("style", v) : el.setAttribute(k, v);
  el.append(...kids.flat().filter(Boolean));
  return el;
}
document.head.append(h("style", { id: "look" }, CSS_TEXT));

/* Where a rule is. */
const LINES = source.flatMap((text, i) => { const m = text.match(/^([.#a-z][^{@]*)\{/i); return m ? [{ line: i + 1, list: m[1].split(/,(?![^(]*\))/).map((s) => s.trim()) }] : []; }).filter((r) => !r.list.some((s) => /^(button|input|select|:|\*)(?![\w.-])/.test(s) && r.list.length > 1));
// These say what state a part is in. The part stays the same one, so all states change together until only one is chosen.
const STATES = new Set("on lit chosen open some alert shut off css gsap top low tiny live faint own fresh awake titled wrap fixed none one only edits".split(" "));
const PLAIN = /^[a-z]*(\.[\w-]+)+$/i, ASKS = /::|:(hover|focus|active|disabled|focus-within|focus-visible)/;
const place = new Map();
for (const { line, list } of LINES) for (const s of list) if (!ASKS.test(s)) { const had = place.get(s); if (!had || (had.many && list.length === 1)) place.set(s, { line, many: list.length > 1 }); }
const simple = [...place.keys()].filter((s) => PLAIN.test(s)).map((s) => ({ s, of: s.split(".").slice(1) })), deep = [...place.keys()].filter((s) => !PLAIN.test(s));

/** The rule that makes an element what it is: its own class, or the way it is reached from its parent. */
function ruleOf(el) {
  const names = [...el.classList];
  if (names.includes("cell")) return ".box .cell";
  const own = simple.filter((r) => el.matches(r.s) && (r.of.length === 1 || !r.of.slice(1).some((c) => STATES.has(c))) && !(r.of.length === 1 && STATES.has(r.of[0]) && names[0] !== r.of[0]));
  own.sort((a, b) => b.of.length - a.of.length || names.indexOf(a.of[0]) - names.indexOf(b.of[0]));
  if (own.length) return own[0].s;
  return deep.filter((s) => { try { return el.matches(s); } catch { return false; } }).at(-1);
}
const NAMES = { ".square": "Icon button", ".square.to": "Size button", ".set.joined": "Joined buttons", ".set": "Button group", ".ghost": "Button", ".primary": "Main button", ".quiet": "Quiet button", ".count": "Changes button", ".play": "Play button", ".seg": "Segments", ".field": "Number field", ".box .cell": "Spacing value", ".field.plain": "Colour value", ".num": "Value", ".name": "Field name", ".dot": "Change dot", ".sec": "Card", ".sechead": "Card head", ".secbody": "Card body", ".part": "Part title", ".plus": "Plus", ".picker": "Font button", ".picker.weight": "Weight button", ".search": "Text field", ".box.margin": "Margin box", ".box.padding": "Padding box", ".box.place": "Position box", ".matrix": "Alignment", ".tint": "Colour row", ".swatch": "Swatch", ".pop": "Pop-up", ".pop.weights": "Weight list", ".tintpop": "Colour picker", ".srow": "Site colour", ".shade": "Shade", ".hue": "Hue", ".lrow": "Layer", ".group": "Layer group", ".eye": "Eye", ".lname": "Layer name", ".kind": "Layer icon", ".compitem": "Component line", ".change": "Change", ".stephead": "Step", ".two button": "Choice", ".knot": "Step mark", ".who": "Changed element", ".bin": "Bin", ".card": "Message", ".send": "Apply block", ".pair": "Button pair", ".top": "Top bar", ".bottom": "Timeline", ".tlbar": "Timeline bar", ".trow": "Track", ".tname": "Track name", ".ruler": "Time ruler", ".mini": "Small timeline", ".size": "Page size", ".ways": "Page view", ".zoom": "Zoom", ".map": "Map", ".toast": "Short message", ".empty": "Hint", ".inside": "Nested values", ".inhead": "Nested head", ".inrow": "Nested element", ".grab": "Handle", ".ov.main": "Selection frame", ".tag": "Time label" };
function stamp(root) {
  for (const el of root.querySelectorAll("*")) {
    if (el.namespaceURI !== page.namespaceURI || el.closest("[data-ds]") || /(^| )ds-/.test(el.className)) continue;
    const s = ruleOf(el);
    if (!s) continue;
    el.dataset.tw = `${FILE}:${place.get(s).line}:0`;
    if (NAMES[s]) el.dataset.twc = NAMES[s];
  }
}

/* Values. Each sample carries a value as it is written, and what it is changed to goes into the whole page. */
const from = source.findIndex((t) => /^export const TOKENS/.test(t));
const tokens = [...TOKENS.matchAll(/^(--[\w-]+):(.+);$/gm)].map(([, name, value]) => ({ name, value, line: source.findIndex((t, i) => i > from && t.startsWith(`${name}:`)) + 1 }));
const WORD = "The quick brown fox, 0123456789", SQUARES = () => [h("i"), h("i")];
const HOW = [
  [/^--size/, "type", "font-size", (v) => h("p", { class: "ds-type", style: `margin:0;font-size:${v}` }, WORD)],
  [/^--leading/, "type", "line-height", (v) => h("p", { class: "ds-type", style: `margin:0;width:260px;line-height:${v}` }, `${WORD}. ${WORD}`), (s) => String(Math.round((parseFloat(s.lineHeight) / parseFloat(s.fontSize)) * 1000) / 1000)],
  [/^--tracking/, "type", "letter-spacing", (v) => h("p", { class: "ds-type", style: `margin:0;letter-spacing:${v}` }, WORD), (s) => `${Math.round((parseFloat(s.letterSpacing) / parseFloat(s.fontSize)) * 1000) / 1000 || 0}em`],
  [/^--face/, "type", "font-family", (v) => { const p = h("p", { class: "ds-type" }, WORD); p.style.margin = 0; p.style.fontFamily = v; return p; }],
  [/^--round/, "shape", "border-top-left-radius", (v) => h("div", { class: "ds-round", style: `border-radius:${v}` })],
  [/^--gap/, "shape", "column-gap", (v) => h("div", { class: "ds-gap", style: `gap:${v}` }, SQUARES())],
  [/^--pad/, "shape", "padding-top", (v) => h("div", { class: "ds-pad", style: `padding:${v}` }, h("i"))],
  [/^--control/, "shape", "height", (v) => h("div", { class: "ds-bar", style: `height:${v}` })],
];
const COLOUR = [null, "colour", "background-color", (v) => h("div", { class: "ds-chip", style: `background-color:${v}` })];
const USE = { "--text": "text", "--bright": "active and values", "--mute": "names, quiet text", "--dim": "words after a name", "--faint": "zeros, lines", "--back": "behind everything", "--card": "cards", "--row": "fields and rows", "--soft": "buttons, row under the pointer", "--hover": "under the pointer, chosen", "--line": "groups of layers", "--border": "edges of cards", "--accent": "selection, changes, motion", "--space": "spacing on the page", "--comp": "components", "--warm": "Claude waits for you", "--red": "takes away", "--size": "everything", "--size-small": "labels, counters", "--size-tiny": "numbers on rulers", "--size-value": "time, weight", "--size-list": "lists of fonts", "--leading": "line height", "--tracking": "letter spacing", "--face": "typeface", "--control": "height of a button and a field", "--gap": "between fields", "--gap-wide": "between an icon and its name", "--pad": "inside cards, rows and bars", "--round": "buttons and fields", "--round-box": "boxes", "--round-card": "cards", "--round-float": "pop-ups", "--round-tag": "labels" };
const samples = tokens.flatMap((t) => {
  const how = HOW.find(([q]) => q.test(t.name)) || (CSS.supports("color", t.value) && COLOUR);
  if (!how) return [];
  const [, kind, prop, make, read = (s) => s.getPropertyValue(prop)] = how, el = make(t.value);
  el.dataset.tw = `${FILE}:${t.line}:0`; el.dataset.twc = `Value ${t.name.slice(2).replace(/-/g, " ")}`; el.dataset.ds = "";
  return [{ ...t, kind, el, read }];
});
const label = (name, more) => h("div", { class: "ds-name" }, h("b", {}, name), more && ` ${more}`);
const shown = (list) => list.length > 0 && h("div", { class: "ds-row" }, list.map((s) => h("div", { class: "ds-item" }, s.el, h("div", { class: "ds-name" }, h("b", {}, s.name.slice(2)), h("br"), s.name === "--face" ? "Azeret Mono" : s.value, h("br"), USE[s.name] || ""))));
/** Values of one kind. groups: title and a pattern for the names, what fits none of them stands first without a title. */
const values = (kind, groups) => {
  const all = samples.filter((s) => s.kind === kind), of = (s) => Object.keys(groups).find((g) => groups[g].test(s.name));
  return [shown(all.filter((s) => !of(s))), ...Object.keys(groups).map((g) => part(g, shown(all.filter((s) => of(s) === g))))];
};
/** A value changed on its sample is used by every part at once. */
function spread() {
  for (const s of samples) { const now = s.read(getComputedStyle(s.el)); s.was ??= now; if (now === s.was) document.body.style.removeProperty(s.name); else document.body.style.setProperty(s.name, now); }
}

/* Sounds, drawn as they fall and rise: time to the right, pitch upwards, thicker is louder. */
const HEARD = { tick: "a value moves by a notch, here a short drag", press: "a button", on: "a switch, a layer is hidden or shown", select: "an element is selected", open: "something unfolds", close: "something folds", sent: "changes went to Claude Code", done: "Claude Code has written them" };
const lasts = (tones) => Math.max(...tones.map((t) => (t.at || 0) * 1000 + t.ms)), LONGEST = Math.max(...Object.values(SOUNDS).map(lasts));
const all = Object.values(SOUNDS).flat().flatMap((t) => [t.f, t.to || t.f]), LOW = Math.log(Math.min(...all)), HIGH = Math.log(Math.max(...all));
function sounds() {
  const W = 176, H = 56, x = (ms) => 6 + (ms / LONGEST) * (W - 12), y = (f) => Math.round((8 + (1 - (Math.log(f) - LOW) / (HIGH - LOW)) * (H - 16)) * 10) / 10;
  return h("div", { class: "ds-row" }, Object.entries(SOUNDS).map(([name, tones]) => {
    const lines = tones.map((t) => { const from = (t.at || 0) * 1000; return `<path d="M${x(from)} ${y(t.f)}L${Math.max(x(from) + 1, x(from + t.ms))} ${y(t.to || t.f)}" stroke-width="${t.vol * 70}"/>`; }).join("");
    const b = h("button", { type: "button", class: "ds-sound", "data-sound": name, "aria-label": `Play ${name}` });
    b.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${lines}</svg><i></i>`;
    return h("div", { class: "ds-item" }, b, h("div", { class: "ds-name", style: "max-width:176px" }, h("b", {}, name), ` ${Math.round(lasts(tones))} ms`, h("br"), HEARD[name] || ""));
  }));
}
// On the window, because while the page is edited FACET keeps every click on the document for itself.
addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-sound]");
  if (!b) return;
  const name = b.dataset.sound, times = name === "tick" ? 8 : 1, gap = 70, long = lasts(SOUNDS[name]) + (times - 1) * gap;
  for (let i = 0; i < times; i++) setTimeout(() => play(name, true), i * gap);
  b.lastChild.animate([{ opacity: 1, left: "6px" }, { opacity: 1, left: `${times > 1 ? 170 : 6 + (long / LONGEST) * 164}px` }], { duration: Math.max(120, long) });
}, true);

/* Parts of the editor. */
const shots = new Map();
/** What is drawn on a canvas does not come along by itself. */
function copyOf(node) {
  const copy = document.importNode(node, true), to = copy.querySelectorAll("canvas");
  node.querySelectorAll("canvas").forEach((c, i) => { if (c.width && c.height) to[i].getContext("2d").drawImage(c, 0, 0); });
  return copy;
}
/** A still copy: what was typed is not part of the markup, so it is written into it. */
window.take = (name, node) => {
  const copy = copyOf(node), pairs = (q) => [...node.querySelectorAll(q)].map((n, i) => [n, copy.querySelectorAll(q)[i]]);
  for (const [n, c] of pairs("input")) c.setAttribute("value", n.value);
  for (const [n, c] of pairs("select")) c.selectedIndex = n.selectedIndex;
  for (const [n, c] of pairs("iframe")) if (c) c.src = "/ui/sample.html";
  if (node.matches(".stage")) copy.style.height = `${node.clientHeight}px`;
  if (node.matches(".bottom")) copy.style.height = `${node.offsetHeight}px`;
  if (node.matches(".left,.kit,.path")) copy.style.width = `${node.offsetWidth}px`;
  for (const c of [copy, ...copy.querySelectorAll("[inert]")]) c.removeAttribute("inert");
  copy.removeAttribute("id"); copy.hidden = false; copy.classList.remove("fresh");
  shots.set(name, copy);
};
const whole = (name) => shots.has(name) && copyOf(shots.get(name));
/** One part out of a shot, or nothing when the editor has no such part any more. */
const bit = (name, q, change) => { const n = shots.get(name)?.querySelector(q)?.cloneNode(true); if (n) change?.(n); return n; };
const attr = (k, v) => (n) => n.setAttribute(k, v), pressed = (v) => attr("aria-pressed", String(v)), disabled = attr("disabled", "");
const box = (width, ...kids) => h("div", { style: `width:${width}px` }, ...kids);
const item = (name, more, ...kids) => { const list = kids.flat().filter(Boolean); return list.length ? h("div", { class: "ds-item" }, label(name, more), h("div", { class: "ds-slot" }, list)) : (console.warn(`Not found in the editor: ${name}`), null); };
const column = (width, name, ...kids) => { const n = item(name, "", ...kids); if (n) n.style.width = `${width}px`; n?.lastChild.classList.add("ds-column"); return n; };
const wide = (name, more, ...kids) => { const n = item(name, more, ...kids); n?.classList.add("ds-full"); return n; };
/** A section of the page. Sections may stand inside others, and the list of components has the same groups, so nothing has to be sorted twice. */
function part(title, ...rows) { return h("section", { class: "ds-part", id: title.toLowerCase().replace(/\W+/g, "-"), "data-tw": "ui/page.css:1:0", "data-twg": title }, h("h2", {}, title), ...rows.flat()); }
const row = (...kids) => h("div", { class: "ds-row" }, ...kids);
const field = (name, i = 0, change) => { const n = shots.get(name)?.querySelectorAll(".field:not(.cell,.plain)")[i]?.cloneNode(true); if (n) { change?.(n); return box(132, n); } };

/** A layer looks like one only inside a list. */
const line = (n) => { const list = h("div", { class: "layers one" }, n); return n && box(240, list); };

const usual = (n) => { n.removeAttribute("disabled"); n.setAttribute("aria-pressed", "false"); };
const buttons = () => part("Buttons",
  row(item("Button", "usual, chosen, off", bit("apply", ".ghost"), bit("apply", ".ghost", pressed(true)), bit("apply", ".ghost", disabled)),
    item("Main button", "ready, off", bit("apply", ".primary"), bit("apply", ".primary", (n) => { disabled(n); n.textContent = "Sent"; })),
    item("Icon button", "usual, chosen, off", [pressed(false), pressed(true), disabled].map((f) => bit("top", ".square:not(.to)", (n) => { usual(n); f(n); }))),
    item("Joined buttons", "sizes of the page", bit("top", ".set.joined")),
    item("Changes button", "none, some, Claude waits", bit("top", ".count"), whole("top changed"), whole("top waiting")),
    item("Play", "", bit("bar", ".play"))),
  row(item("Segments", "words", bit("top", ".seg")),
    item("Segments", "in a card", box(268, bit("now", ".seg:last-of-type"))),
    item("Segments", "icons", box(268, bit("Typography", ".seg")))));
const fields = () => part("Fields",
  row(item("Number field", "usual, held, changed, lit, without a scale", field("Appearance", 0), field("Appearance", 0, (n) => n.classList.add("on")), field("Position changed", 4), field("Appearance", 0, (n) => n.classList.add("lit")), field("Position", 0)),
    item("Text field", "", box(268, bit("question", ".search")))),
  part("Fonts", row(item("Font", "", box(268, bit("Typography", ".picker"))), item("Weight", "", box(268, bit("Typography", ".picker.weight"))))),
  part("Colour", row(item("Colour row", "linked to a colour of the site, plain, hidden", box(268, bit("Appearance", ".tint:not(.fixed)")), box(268, bit("Appearance", ".tint.fixed")), box(268, bit("Appearance", ".tint:not(.fixed)", (n) => n.classList.add("off")))),
    item("Swatch", "", bit("Appearance", ".swatch"), bit("Appearance", ".swatch", (n) => n.classList.add("none"))))));
const lines = () => part("Rows",
  row(item("Card head", "open", box(284, bit("Spacing", ".sechead"))), item("Part title", "", box(268, bit("Appearance", ".part"))),
    item("Component", "", box(240, bit("components", ".compitem"))), item("Short message", "", h("div", { class: "toast" }, "Copied. Paste it into Claude Code."))),
  part("Layer", row(item("Layer", "usual, chosen", line(bit("layers", ".node:not(.group):not(.chosen)")), line(bit("now", ".node"))))));

function build() {
  const cards = ["now", "Position", "Typography", "Spacing", "Layout", "Appearance"];
  return h("main", { class: "ds-page" },
    h("h1", {}, "FACET design system"),
    part("Value",
      part("Colours", values("colour", { Text: /^--(text|bright|mute|dim|faint)$/, Surfaces: /^--(back|card|row|soft|hover)$/, Lines: /^--(line|border)$/, Signals: /^--(accent|space|comp|warm|red)$/ })),
      part("Type", values("type", { Size: /^--size/ })),
      part("Shape", values("shape", { Corners: /^--round/ }))),
    part("Sounds", sounds()),
    buttons(), fields(), lines(),
    part("Top bar", wide("Top bar", "", whole("top"))),
    part("Settings", row(cards.map((c) => { const n = column(284, c === "now" ? "Current layer" : c, whole(c)); if (n && c !== "now") n.dataset.twg = c; return n; })), row(column(284, "Nothing selected", bit("nothing", ".empty")))),
    part("Pop-ups", row(column(280, "Colour", whole("colour")), column(272, "Font", whole("font")), column(268, "Weight", whole("weight")))),
    part("Lists", row(column(256, "Components", ...(shots.get("components") ? [whole("components")] : [])), column(256, "Layers", whole("layers")), column(256, "Path of the current layer", whole("path")))),
    part("Changes", row(column(284, "List of changes", whole("changes")), column(284, "Ready to send", whole("apply")), column(284, "Nobody listens", whole("waiting")), column(284, "A question", whole("question")), column(284, "At work", whole("working")))),
    part("History", row(column(284, "Steps, branches and a choice", whole("history")))),
    part("Timeline", wide("Folded", "", whole("bar")), wide("Open", "", whole("timeline"))),
    part("Canvas", wide("Frames and spacing", "", whole("frames")), wide("Zoomed out", "with rulers, zoom, map and handles", (() => { const n = whole("zoomed"); n?.classList.add("metered", "zoomed", "ruled"); return n; })())));
}

const actor = h("iframe", { class: "ds-capture", src: "/ui/sample.html?editor", tabindex: "-1", "aria-hidden": "true", style: `width:${Math.max(900, page.clientWidth - 96)}px;height:900px` });
const note = h("p", { class: "ds-wait" }, "Collecting the parts of the editor…");
await new Promise((done) => { window.finished = done; document.body.append(note, actor); });
note.remove(); actor.remove();
const main = build();
document.body.append(main);
for (const n of main.querySelectorAll("button, input, select")) n.setAttribute("tabindex", "-1");
stamp(main);
new MutationObserver(spread).observe(document.head, { childList: true, subtree: true, characterData: true });
spread();
page.removeAttribute("data-facet-wait");
