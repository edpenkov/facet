// Puts the tool into a site. The site gets a full copy of facet/, so its builds do not depend on this repository.
// Every step can be repeated safely: it looks first and changes only what is missing.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FILE as CONFIG, load } from "../facet/config.mjs";
import { generate } from "../facet/generate.mjs";

const HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SELF = JSON.parse(fs.readFileSync(path.join(HOME, "package.json"), "utf8"));
const MANIFEST = "facet/version.json";
const DEPS = ["@babel/parser", "magic-string"]; // the loader needs these in the site
const COMMAND = ".claude/commands/facet.md";

const read = (f) => fs.readFileSync(f, "utf8");
const has = (f) => fs.existsSync(f);
const json = (f, or) => { if (!has(f)) return or; try { return JSON.parse(read(f)); } catch { throw new Error(`${f} is not valid JSON. Fix it and run this again.`); } };
const write = (f, text) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const writeJson = (f, v) => write(f, `${JSON.stringify(v, null, 2)}\n`);
const posix = (p) => p.split(path.sep).join("/");
const walk = (dir) => (has(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name !== ".DS_Store").map((e) => posix(path.relative(dir, path.join(e.parentPath, e.name)))).sort() : []);
const hash = (f) => createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 16);
const say = (mark, text) => console.log(`  ${mark} ${text}`);

/** Files of the tool itself. generated/ and version.json belong to the site. */
const core = (root) => walk(path.join(root, "facet")).filter((f) => !f.startsWith("generated/") && f !== "version.json");

function site(root) {
  const pkg = json(path.join(root, "package.json"), null);
  if (!pkg) throw new Error("No package.json here. Run this in the root folder of the site.");
  if (path.resolve(root) === HOME) throw new Error("This is the FACET repository itself. Run this in a site.");
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (!deps.next) throw new Error("This site does not use Next.js. FACET supports Next.js with the App Router only, see docs/ARCHITECTURE.md.");
  const app = ["app", "src/app"].find((d) => has(path.join(root, d)));
  if (!app) throw new Error("No app/ or src/app/ folder. FACET needs the App Router.");
  return { root, deps, app };
}

/** The core files that were edited inside the site since the last install. */
export function edited(root) {
  const m = json(path.join(root, MANIFEST), null);
  if (!m) return [];
  return Object.keys(m.files).filter((f) => has(path.join(root, "facet", f)) && hash(path.join(root, "facet", f)) !== m.files[f]);
}

function copyCore(root) {
  const fresh = core(HOME), old = json(path.join(root, MANIFEST), null);
  for (const f of fresh) { const to = path.join(root, "facet", f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(HOME, "facet", f), to); }
  // Remove only what an earlier version of the tool put there.
  for (const f of Object.keys(old?.files || {})) if (!fresh.includes(f)) fs.rmSync(path.join(root, "facet", f), { force: true });
  writeJson(path.join(root, MANIFEST), { version: SELF.version, files: Object.fromEntries(fresh.map((f) => [f, hash(path.join(HOME, "facet", f))])) });
  write(path.join(root, COMMAND), read(path.join(HOME, COMMAND)));
}

/** First guess at the settings. The person checks them once, in facet.config.json. */
export function guess({ root, app, deps }) {
  const src = app.startsWith("src/") ? "src/" : "";
  const components = [`${src}components`, "components", `${app}/components`].filter((d, i, a) => a.indexOf(d) === i && has(path.join(root, d)));
  const css = ["globals.css", "global.css"].map((f) => `${app}/${f}`).concat(`${src}styles/globals.css`).find((f) => has(path.join(root, f))) || `${app}/globals.css`;
  const count = new Map();
  if (!deps.tailwindcss) for (const dir of new Set([app, ...components])) for (const f of walk(path.join(root, dir)).filter((x) => x.endsWith(".css"))) {
    for (const [, kind, n] of read(path.join(root, dir, f)).matchAll(/@media[^{]*?\((min|max)-width:\s*(\d+)(?:\.\d+)?px\)/g)) {
      const at = kind === "max" && n % 10 ? Number(n) + 1 : Number(n); // max-width: 767px means that desktop starts at 768
      if (at > 390 && at <= 1440) count.set(at, (count.get(at) || 0) + 1);
    }
  }
  const breakpoint = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || 768;
  return { components: components.length ? components : [`${src}components`], breakpoint, tokens: { file: css, color: "color", font: "font" }, rules: [] };
}

const ROOT_LAYOUT = /<\/body>/;
const layouts = ({ root, app }) => walk(path.join(root, app)).filter((f) => /(^|\/)layout\.(tsx|jsx|js)$/.test(f)).map((f) => `${app}/${f}`).filter((f) => ROOT_LAYOUT.test(read(path.join(root, f))));
const configFile = (root) => ["next.config.ts", "next.config.mjs", "next.config.js"].find((f) => has(path.join(root, f)));
const toFacet = (file, what) => { const p = posix(path.relative(path.dirname(file), `facet/${what}`)); return p.startsWith(".") ? p : `./${p}`; };
const afterDirectives = (code, line) => { const m = code.match(/^(?:\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/|["']use \w+["'];?))*\s*/)[0]; return m + line + code.slice(m.length); };

/** Each step: done() looks, fix() changes. fix() returns false when a person has to do it, then `manual` is shown. */
export function steps(s) {
  const { root, app } = s, at = (f) => path.join(root, f);
  const api = `${app}/api/facet/route.ts`, page = `${app}/design-system/page.tsx`, own = `${app}/design-system/layout.tsx`;
  const cfg = configFile(root);
  const missing = () => { const p = json(at("package.json")), d = { ...p.dependencies, ...p.devDependencies }; return DEPS.filter((x) => !d[x]); };
  return [
    { name: CONFIG, done: () => has(at(CONFIG)), fix: () => writeJson(at(CONFIG), guess(s)) },
    { name: "packages for the loader", done: () => !missing().length, manual: `install as dev dependencies: ${DEPS.join(" ")}`,
      fix: () => {
        const [pm, add] = has(at("pnpm-lock.yaml")) ? ["pnpm", "add"] : has(at("yarn.lock")) ? ["yarn", "add"] : has(at("bun.lock")) || has(at("bun.lockb")) ? ["bun", "add"] : ["npm", "install"];
        try { execFileSync(pm, [add, "-D", ...missing()], { cwd: root, stdio: "inherit", shell: process.platform === "win32" }); } catch { return false; }
      } },
    { name: "inbox route", done: () => has(at(api)), fix: () => write(at(api), `export { GET, POST } from "${toFacet(api, "api")}";\n`) },
    { name: "design system page", done: () => has(at(page)), fix: () => {
      write(at(page), `import DesignSystem from "${toFacet(page, "DesignSystem")}";\n\nexport default async function Page({ searchParams }: { searchParams: Promise<{ c?: string }> }) {\n  return <DesignSystem only={(await searchParams).c} />;\n}\n`);
      // Without app/layout there is no <html> for this page, so it brings its own.
      if (!["tsx", "jsx", "js"].some((x) => has(at(`${app}/layout.${x}`))) && !has(at(own))) write(at(own), `import type { ReactNode } from "react";\nimport FacetLayer from "${toFacet(own, "FacetLayer")}";\n\nexport default function DesignSystemLayout({ children }: { children: ReactNode }) {\n  return (\n    <html lang="en">\n      <body>\n        {children}\n        {process.env.NODE_ENV === "development" && <FacetLayer />}\n      </body>\n    </html>\n  );\n}\n`);
    } },
    { name: `withFacet in ${cfg || "next.config"}`, done: () => !!cfg && /withFacet\(/.test(read(at(cfg))),
      manual: `in next.config wrap what you export: import { withFacet } from "./facet/next.mjs"; export default withFacet(config);`,
      fix: () => {
        if (!cfg) return write(at("next.config.mjs"), `import { withFacet } from "./facet/next.mjs";\n\nexport default withFacet({});\n`);
        const code = read(at(cfg)), out = code.replace(/^export default ([\w$]+);?[ \t]*$/m, "export default withFacet($1);");
        if (out === code) return false;
        write(at(cfg), afterDirectives(out, `import { withFacet } from "./facet/next.mjs";\n`));
      } },
    { name: "FacetLayer in the root layout", done: () => layouts(s).length > 0 && layouts(s).every((f) => /<FacetLayer/.test(read(at(f)))),
      manual: `put {process.env.NODE_ENV === "development" && <FacetLayer />} before </body>, imported from facet/FacetLayer`,
      fix: () => {
        const all = layouts(s).filter((f) => !/<FacetLayer/.test(read(at(f))));
        if (!all.length) return false;
        for (const f of all) write(at(f), afterDirectives(read(at(f)).replace(/^([ \t]*)(.*?)[ \t]*<\/body>/m, (_, sp, before) => `${before ? `${sp}${before}\n` : ""}${sp}  {process.env.NODE_ENV === "development" && <FacetLayer />}\n${sp}</body>`), `import FacetLayer from "${toFacet(f, "FacetLayer")}";\n`));
      } },
    { name: "facet server in .mcp.json", done: () => !!json(at(".mcp.json"), {}).mcpServers?.facet,
      fix: () => { const m = json(at(".mcp.json"), {}); writeJson(at(".mcp.json"), { ...m, mcpServers: { ...m.mcpServers, facet: { command: "node", args: ["facet/mcp.mjs"], timeout: 600000 } } }); } },
    { name: ".facet in .gitignore", done: () => has(at(".gitignore")) && /^\/?\.facet\/?$/m.test(read(at(".gitignore"))),
      fix: () => { const g = has(at(".gitignore")) ? read(at(".gitignore")) : ""; write(at(".gitignore"), `${g}${g && !g.endsWith("\n") ? "\n" : ""}.facet/\n`); } },
  ];
}

/** Headers that forbid framing also block the editor, because it shows the site in an iframe. */
function warnings({ root }) {
  const cfg = configFile(root), code = cfg ? read(path.join(root, cfg)) : "", out = [];
  if (/X-Frame-Options/i.test(code) && !/SAMEORIGIN/i.test(code)) out.push(`${cfg} sends X-Frame-Options: in development it must be SAMEORIGIN, or the editor stays empty.`);
  if (/frame-ancestors\s+'none'/.test(code)) out.push(`${cfg} has frame-ancestors 'none': in development it must be 'self', or the editor stays empty.`);
  return out;
}

function connect(s) {
  let ok = true;
  for (const st of steps(s)) {
    if (st.done()) { say("✓", st.name); continue; }
    if (st.fix() === false) { ok = false; say("!", `${st.name}. By hand: ${st.manual}`); } else say("+", st.name);
  }
  load(s.root); // stops here if the settings cannot work
  generate(s.root);
  for (const w of warnings(s)) say("!", w);
  return ok;
}

export function init(root, { force } = {}) {
  const s = site(root);
  if (has(path.join(root, MANIFEST))) return update(root, { force });
  if (has(path.join(root, "facet")) && !force) throw new Error("There already is a facet/ folder that this command did not make. To replace the files in it, run again with --force.");
  console.log(`Adding FACET ${SELF.version}`);
  copyCore(root); say("+", "facet/");
  const ok = connect(s);
  console.log(`\nCheck ${CONFIG}: breakpoint ${load(root).breakpoint}px, components in ${load(root).components.join(", ")}.\nThen restart the dev server, open the site and click the pencil in the bar at the top. In Claude Code run /facet.`);
  return ok;
}

export function update(root, { force } = {}) {
  const s = site(root), m = json(path.join(root, MANIFEST), null);
  if (!m) throw new Error("FACET is not installed here. Run: facet init");
  const mine = edited(root);
  if (mine.length && !force) throw new Error(`These files were edited in the site and would be lost:\n${mine.map((f) => `  facet/${f}`).join("\n")}\nMove the edits to the FACET repository, or run again with --force.`);
  console.log(m.version === SELF.version ? `FACET ${SELF.version}, same version, files refreshed` : `FACET ${m.version} → ${SELF.version}`);
  copyCore(root);
  const ok = connect(s);
  console.log("\nRestart the dev server.");
  return ok;
}

export function doctor(root) {
  const s = site(root), m = json(path.join(root, MANIFEST), null);
  console.log(m ? `FACET ${m.version}${m.version === SELF.version ? "" : `, ${SELF.version} is available`}` : "FACET is not installed here. Run: facet init");
  let ok = !!m;
  for (const st of steps(s)) { const d = st.done(); ok &&= d; say(d ? "✓" : "✗", st.name); }
  try { load(root); } catch (e) { ok = false; say("✗", e.message); }
  for (const f of edited(root)) say("!", `facet/${f} was edited in this site`);
  for (const w of warnings(s)) say("!", w);
  return ok;
}
