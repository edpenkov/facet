import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { doctor, edited, guess, init, update } from "../bin/install.mjs";
import { load } from "../facet/config.mjs";
import { scan } from "../facet/generate.mjs";

console.log = () => {}; // the commands talk to a person
const pkg = { dependencies: { next: "16" }, devDependencies: { "@babel/parser": "8", "magic-string": "1" } }; // nothing to download
function site(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tw-"));
  for (const [f, text] of Object.entries({ "package.json": JSON.stringify(pkg), ...files })) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); }
  return root;
}
const read = (root, f) => fs.readFileSync(path.join(root, f), "utf8");
const LAYOUT = `import "./globals.css";\nexport default function L({ children }) {\n  return <html><body>{children}</body></html>;\n}\n`;
const CONFIG = `import type { NextConfig } from "next";\nconst config: NextConfig = {};\nexport default config;\n`;
const plain = () => site({ "next.config.ts": CONFIG, "src/app/layout.tsx": LAYOUT, "src/components/ui/Card.tsx": "export function Card() {}", ".gitignore": "node_modules", ".mcp.json": `{"mcpServers":{"other":{"command":"x"}}}` });

test("init connects a site and can be repeated", () => {
  const root = plain();
  assert.equal(init(root), true);
  assert.match(read(root, "next.config.ts"), /from "\.\/facet\/next\.mjs"[\s\S]*export default withFacet\(config\);/);
  assert.match(read(root, "src/app/layout.tsx"), /import FacetLayer from "\.\.\/\.\.\/facet\/FacetLayer"[\s\S]*<FacetLayer \/>}\s*<\/body>/);
  assert.match(read(root, "src/app/api/facet/route.ts"), /"\.\.\/\.\.\/\.\.\/\.\.\/facet\/api"/);
  assert.deepEqual(Object.keys(JSON.parse(read(root, ".mcp.json")).mcpServers), ["other", "facet"]);
  assert.equal(read(root, ".gitignore"), "node_modules\n.facet/\n");
  assert.match(read(root, "facet/generated/registry.ts"), /src\/components\/ui\/Card\.tsx/);
  assert.match(read(root, "facet/generated/engines.ts"), /No GSAP/);
  assert.equal(doctor(root), true);
  const before = read(root, "src/app/layout.tsx");
  assert.equal(init(root), true);
  assert.equal(read(root, "src/app/layout.tsx"), before);
});
test("update keeps settings, removes old files and does not lose edits", () => {
  const root = plain(); init(root);
  const cfg = JSON.stringify({ ...JSON.parse(read(root, "facet.config.json")), breakpoint: 1100 });
  fs.writeFileSync(path.join(root, "facet.config.json"), cfg);
  const m = JSON.parse(read(root, "facet/version.json")); m.files["gone.js"] = "x"; m.version = "0.0.1";
  fs.writeFileSync(path.join(root, "facet/version.json"), JSON.stringify(m)); fs.writeFileSync(path.join(root, "facet/gone.js"), "");
  fs.writeFileSync(path.join(root, "facet/mine.js"), "");
  update(root, { force: true });
  assert.equal(read(root, "facet.config.json"), cfg);
  assert.match(read(root, "facet/generated/site.js"), /1100/);
  assert.equal(fs.existsSync(path.join(root, "facet/gone.js")), false);
  assert.equal(fs.existsSync(path.join(root, "facet/mine.js")), true);
  fs.appendFileSync(path.join(root, "facet/editor/ui.js"), "// mine");
  assert.deepEqual(edited(root), ["editor/ui.js"]);
  assert.throws(() => update(root), /editor\/ui\.js/);
});
test("a config it cannot edit is left alone and reported", () => {
  const code = "module.exports = { a: 1 };\n", root = site({ "next.config.js": code, "app/layout.tsx": LAYOUT });
  assert.equal(init(root), false);
  assert.equal(read(root, "next.config.js"), code);
});
test("refuses folders it cannot work with", () => {
  assert.throws(() => init(site({ "package.json": "{}" })), /Next\.js/);
  assert.throws(() => init(site({})), /App Router/);
  assert.throws(() => init(site({ "app/layout.tsx": LAYOUT, "facet/x.js": "" })), /--force/);
});
test("settings: breakpoint is guessed from CSS, bad values are explained", () => {
  const root = site({ "app/a.css": "@media (max-width: 1099px){} @media (max-width: 1099px){} @media (min-width: 640px){}" });
  assert.equal(guess({ root, app: "app", deps: {} }).breakpoint, 1100);
  assert.equal(load(root).breakpoint, 768);
  fs.writeFileSync(path.join(root, "facet.config.json"), `{"breakpoint":2000}`);
  assert.throws(() => load(root), /breakpoint/);
});
test("components are found in several folders", () => {
  const root = site({ "a/B.tsx": "export const B = 1", "a/B.examples.tsx": "", "c/D.tsx": "export default function D() {}" });
  assert.deepEqual(scan(root, ["a", "c"]).map((x) => [x.name, x.examples]), [["B", "a/B.examples.tsx"], ["D", null]]);
});
