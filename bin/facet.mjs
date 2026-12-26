#!/usr/bin/env node
// facet init | update | doctor. Run it in the root of a Next.js site.
import { doctor, init, update } from "./install.mjs";

const args = process.argv.slice(2), cmd = args.find((a) => !a.startsWith("-")), force = args.includes("--force");
const run = { init, update, doctor }[cmd];
if (!run) {
  console.log(`FACET: Front-end AI Canvas for Editing and Tuning. A visual editor for your own Next.js sites.

  facet init      add it to the site in this folder
  facet update    bring the site to this version, settings stay
  facet doctor    check that everything is connected

  --force         update even if files in facet/ were edited in the site`);
  process.exit(cmd ? 1 : 0);
}
try { process.exitCode = run(process.cwd(), { force }) ? 0 : 1; } catch (e) { console.error(`\n${e.message}`); process.exitCode = 1; }
