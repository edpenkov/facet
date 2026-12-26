import { frame, pages } from "./frame.js";
const sans = "Inter,Geist,Manrope,DM Sans,Plus Jakarta Sans,Outfit,Figtree,Onest,Sora,Space Grotesk,Bricolage Grotesque,Instrument Sans,Hanken Grotesk,Work Sans,Public Sans,Rubik,Golos Text,Unbounded,Schibsted Grotesk,Familjen Grotesk,Red Hat Display,Albert Sans,Urbanist,Lexend,Archivo,Host Grotesk,Funnel Display";
const serif = "Fraunces,Newsreader,Playfair Display,Lora,Source Serif 4,Literata,EB Garamond,Cormorant,Bitter,Roboto Serif";
const mono = "JetBrains Mono,Geist Mono,Fira Code,Roboto Mono,Martian Mono";
const pack = (s, group, fallback) => s.split(",").map((name) => ({ name, group, fallback }));
export const FONTS = [...pack(sans, "Sans", "sans-serif"), ...pack(serif, "Serif", "serif"), ...pack(mono, "Mono", "monospace")];

const url = (name, q) => `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g, "+")}${q}&display=swap`;
function link(doc, href) {
  const old = [...doc.querySelectorAll("link[data-facet-font]")].find((l) => l.href === href);
  if (old) return old.done;
  const l = doc.createElement("link");
  l.rel = "stylesheet"; l.href = href; l.dataset.facetFont = "";
  l.done = new Promise((ok) => { l.onload = () => ok(true); l.onerror = () => ok(false); });
  doc.head.append(l);
  return l.done;
}
// Weights each family has on Google Fonts. A family that is not here, or a range that is refused, goes down the list in loadInSite.
const RANGES = { "100..900": "Inter,Hanken Grotesk,Geist,DM Sans,Outfit,Onest,Public Sans,Work Sans,Albert Sans,Urbanist,Lexend,Archivo,Fraunces,Bitter,Roboto Serif,Geist Mono", "100..800": "Sora,JetBrains Mono,Martian Mono", "100..700": "Roboto Mono", "200..900": "Unbounded,Source Serif 4,Literata", "200..800": "Manrope,Plus Jakarta Sans,Bricolage Grotesque,Newsreader", "300..900": "Figtree,Rubik,Red Hat Display", "300..800": "Host Grotesk,Funnel Display", "300..700": "Space Grotesk,Cormorant,Fira Code", "400..900": "Golos Text,Schibsted Grotesk,Playfair Display", "400..800": "EB Garamond" };
const rangeOf = (name) => Object.keys(RANGES).find((r) => RANGES[r].split(",").includes(name));
/** Load the full family into the site, with every weight we can get. */
export async function loadInSite(f) {
  if (f.site) return true;
  const known = rangeOf(f.name), tries = f.custom && !known ? ["100..900", "200..800", "300..700", "400..700", "400;700"] : [known, "400..700", "400;700"].filter(Boolean);
  const load = async (href) => { const ok = await link(frame.doc, href); if (ok) for (const p of pages) if (p.ready) link(p.doc, href); if (ok) link(document, href); return ok; }; // the editor writes the names of the weights in it
  for (const r of tries) if (await load(url(f.name, `:wght@${r}`))) return true;
  return load(url(f.name, ""));
}
/** Load only the letters needed to draw the name in the picker. */
export const loadSample = (f) => { if (!f.site) link(document, url(f.name, `&text=${encodeURIComponent(f.name)}`)); };

export function siteFonts() {
  const seen = new Map();
  frame.doc.querySelectorAll("body, body *").forEach((el) => {
    const stack = frame.win.getComputedStyle(el).fontFamily, name = stack.split(",")[0].replace(/["']/g, "").trim();
    if (name && !name.startsWith("__nextjs") && !seen.has(name)) seen.set(name, { name, stack, group: "On this page", site: true });
  });
  return [...seen.values()];
}
export const stackOf = (f) => f.stack || `"${f.name}", ${f.fallback || "sans-serif"}`;

export const WEIGHTS = { 100: "Thin", 200: "Extra light", 300: "Light", 400: "Regular", 500: "Medium", 600: "Semibold", 700: "Bold", 800: "Extra bold", 900: "Black" };
const STEPS = Object.keys(WEIGHTS).map(Number);
const bare = (s) => s.replace(/["']/g, "").trim();

/** Weights inside the font-face declarations of one family: "400", "bold" or a variable "200 900". */
export function weightsIn(list) {
  const spans = list.map((w) => String(w).replace("normal", "400").replace("bold", "700").split(/\s+/).map(Number));
  return STEPS.filter((s) => spans.some(([a, b = a]) => s >= a && s <= b));
}

/** Weights of the font that is really drawn. The first name in the stack may not be loaded at all. */
export function weightsOf(el) {
  const s = frame.win.getComputedStyle(el), faces = [...frame.doc.fonts].filter((f) => f.status !== "error");
  const pen = frame.doc.createElement("canvas").getContext("2d");
  const width = (font, w = 400) => { pen.font = `${w} 72px ${font}`; return pen.measureText("Hamburgefonstiv 0123 mmll").width; };
  for (const raw of s.fontFamily.split(",")) {
    const name = bare(raw), mine = faces.filter((f) => bare(f.family) === name);
    if (mine.length) {
      const styled = mine.filter((f) => (f.style === "normal") === (s.fontStyle === "normal"));
      return weightsIn((styled.length ? styled : mine).map((f) => f.weight));
    }
    const generic = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[\w-]+|-apple-system|BlinkMacSystemFont)$/.test(name), css = generic ? name : `"${name}"`;
    if (!generic && ["monospace", "serif"].every((g) => width(`${css}, ${g}`) === width(g))) continue; // not installed
    // A system font does not list its weights, so keep those that draw differently from the previous one.
    const drawn = STEPS.map((w) => width(css, w)), real = STEPS.filter((w, i) => w === 400 || w === 700 || (i > 0 && drawn[i] !== drawn[i - 1] && drawn[i] !== drawn[3] && drawn[i] !== drawn[6]));
    return real;
  }
  return [400, 700];
}
