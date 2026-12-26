// What differs from site to site lives in facet.config.json in the site's root. Everything else in facet/ is the same everywhere.
import fs from "node:fs";
import path from "node:path";

export const FILE = "facet.config.json";
export const DEFAULTS = {
  components: ["components"], // folders with React components
  breakpoint: 768, // from this width on it is the desktop layout
  desktop: 1440, // widths the editor shows
  mobile: 390,
  tokens: { file: "app/globals.css", color: "color", font: "font" }, // --color-* and --font-* in this file
  pictures: "", // folder for old pictures of the history, outside the project. Empty: ~/FACET/<site>
  rules: [], // extra rules for Claude on this site, in plain words
};

/** Settings of one site, with defaults for what is missing. Throws with a clear message when a value cannot work. */
export function load(root) {
  const f = path.join(root, FILE);
  let own = {};
  if (fs.existsSync(f)) try { own = JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { throw new Error(`${FILE} is not valid JSON: ${e.message}`); }
  const c = { ...DEFAULTS, ...own, tokens: { ...DEFAULTS.tokens, ...own.tokens } };
  c.components = [].concat(c.components);
  for (const k of ["breakpoint", "desktop", "mobile"]) if (!(c[k] > 0)) throw new Error(`${FILE}: "${k}" must be a number of pixels.`);
  if (!(c.mobile < c.breakpoint && c.breakpoint <= c.desktop)) throw new Error(`${FILE}: expected mobile < breakpoint <= desktop, got ${c.mobile}, ${c.breakpoint}, ${c.desktop}.`);
  return c;
}
