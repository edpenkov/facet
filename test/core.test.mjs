import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import * as store from "../facet/store.mjs";
import { moduleClass } from "../facet/editor/names.js";
import { unsent } from "../facet/editor/apply.js";
import { weightsIn } from "../facet/editor/fonts.js";
import { tree, labelOf } from "../facet/editor/swatches.js";
import { toText } from "../facet/editor/picks.js";
import { parse, build, bezier, FAMILIES } from "../facet/editor/engines/ease.js";
const { tag } = createRequire(import.meta.url)("../facet/loader.cjs");

test("stamps file, line and component", () => {
  const { code } = tag(`export const Card = () => (\n  <div className="a"><Foo /><b>x</b></div>\n);`, "c/Card.tsx");
  assert.match(code, /<div data-tw="c\/Card\.tsx:2:2" data-twc="Card" className="a">/);
  assert.match(code, /<b data-tw=/);
  assert.match(code, /<Foo \/>/); // unknown components are left alone
});
test("memo and generic components survive", () => {
  const { code } = tag(`const Row = memo(function <T,>(p: T) { return <li key={1}>{String(p)}</li>; });`, "r.tsx");
  assert.match(code, /data-twc="Row" key/);
});
test("a shared wrapper is told apart by the class it is given", () => {
  const { code } = tag(`export const R = ({ className }) => <div className={className}><i className={s.className} /></div>;`, "R.tsx");
  const expr = code.match(/data-tw=\{(.+?)\} data-twc/)[1], id = (className) => new Function("className", `return ${expr}`)(className);
  assert.equal(id("Home-module__x__card Home-module__x__wide"), "R.tsx:1:36#Home-module__x__card");
  assert.equal(id("mt-4 flex"), "R.tsx:1:36");
  assert.equal(id(undefined), "R.tsx:1:36");
  assert.match(code, /<i data-tw="R/);
  assert.match(tag(`const R = (props) => <b className={cx("a", props.className)} />;`, "R.tsx").code, /exec\(props\.className/);
});
test("broken code is left for Next to report", () => assert.equal(tag("<div", "x.tsx"), null));
test("eases round trip in both engines", () => {
  for (const [name, f] of Object.entries(FAMILIES)) for (const d of ["in", "out", "inOut"]) {
    for (const e of f.only ? ["gsap"] : ["css", "gsap"]) {
      const r = parse(build(e, name, d));
      assert.equal(r.family, name); assert.equal(r.dir, d);
    }
  }
  assert.ok(Math.abs(bezier([0, 0, 1, 1])(0.3) - 0.3) < 1e-3);
});
test("inbox rejects path tricks and keeps order", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tw-"));
  const b = store.create(root, { page: {}, edits: [1] });
  assert.equal(store.list(root)[0].id, b.id);
  assert.throws(() => store.load(root, "../../etc/passwd"));
});
test("dragged elements read well as chat text", () => {
  const r = { page: "/", name: "Card image", tag: "img", component: "Card", text: "", index: 1, count: 3, image: "/a.webp", tw: "src/app/[[...slug]]/Card.tsx:12:4" };
  assert.equal(toText([r]), "Card image <img> in Card, src/app/[[...slug]]/Card.tsx:12, page /, no. 2 of 3, image /a.webp\n");
  assert.match(toText([{ ...r, comment: " bigger " }], "Do it"), /^Elements picked.*\n\[1\] Card image.*\n    comment: bigger\n\nDo it\n$/);
});
test("CSS module classes give readable names", () => {
  assert.deepEqual(moduleClass("a Home-module__YeEf2G__heroTitle"), { file: "Home", name: "heroTitle" });
  assert.deepEqual(moduleClass("Home_heroTitle__YeEf2"), { file: "Home", name: "heroTitle" });
  assert.equal(moduleClass("mt-4 flex skip-link"), null);
});
test("font weights come from the font faces", () => {
  assert.deepEqual(weightsIn(["200 500"]), [200, 300, 400, 500]);
  assert.deepEqual(weightsIn(["normal", "bold", "700"]), [400, 700]);
});
test("apply sends each edit once", () => {
  const a = { key: "a", to: "8px" }, b = { key: "b", to: "2px" };
  assert.deepEqual(unsent([a, b], [{ sent: { a: "8px" } }]), [b]);
  assert.deepEqual(unsent([a], [{ sent: { a: "8px" } }, { sent: { a: "9px" } }]), [a]);
});

test("site colours nest by name", () => {
  const show = (list) => list.map((n) => [n.label, n.name, ...(n.kids.length ? [show(n.kids)] : [])]);
  assert.deepEqual(show(tree(["--line", "--home-ink", "--home-ink-soft", "--home-alert-bg"], "home")), [["home", null, [["ink", "--home-ink", [["soft", "--home-ink-soft"]]], ["alert bg", "--home-alert-bg"]]], ["line", "--line"]]);
  assert.deepEqual(show(tree(["--color-ink", "--color-mist"])), [["ink", "--color-ink"], ["mist", "--color-mist"]]);
  assert.equal(labelOf("--color-ink-soft"), "ink soft");
});

test("the timeline shows moving layers with their animations, without wrappers that say nothing", async () => {
  const { rowsOf } = await import("../facet/editor/tracks.js");
  const make = (name, ...kids) => { const el = { name, dataset: { tw: name }, children: kids, parentElement: null }; kids.forEach((k) => { k.parentElement = el; }); return el; };
  const title = make("title"), link = make("link"), wrapper = make("wrapper", link), group = make("group", title, wrapper), other = make("other");
  make("page", other, group);
  const tracks = [{ id: "c", el: link }, { id: "a", el: title }, { id: "b", el: title }, { id: "z", el: other }];
  const show = (rows) => rows.map((r) => `${r.depth} ${r.kind === "track" ? r.track.id : r.kind === "layer" ? r.el.name : "also"}`);
  const rows = rowsOf(tracks, group);
  assert.deepEqual(show(rows), ["0 group", "1 title", "2 a", "2 b", "1 link", "2 c", "-1 also", "0 other", "1 z"]);
  assert.deepEqual(rows[0].all.map((t) => t.id), ["a", "b", "c"]);
  assert.deepEqual(rows[2].rails, [true, true]);
  assert.deepEqual(rows[5].rails, [false, false]);
  assert.deepEqual(show(rowsOf(tracks.slice(0, 3), group, new Set([title]))), ["0 group", "1 title", "1 link", "2 c"]);
});

test("page sizes: closest screen and limits around the breakpoint", async () => {
  const { heightFor, allowed } = await import("../facet/editor/screens.js");
  assert.equal(heightFor("desktop", 1440), 900);
  assert.equal(heightFor("mobile", 391), 844);
  assert.equal(allowed("mobile", 900, 768), 767);
  assert.equal(allowed("desktop", 500, 768), 768);
});

test("a change for both screens takes the place of a change for one", async () => {
  const { replaces } = await import("../facet/editor/state.js");
  const e = (screen, more = {}) => ({ kind: "style", tw: "a:1:1", scope: "all", index: 0, prop: "margin-top", screen, ...more });
  assert.equal(replaces(e("both"), e("desktop")), true);
  assert.equal(replaces(e("both"), e("mobile", { index: 2 })), true); // all copies: the index does not matter
  assert.equal(replaces(e("both"), e("both")), false);
  assert.equal(replaces(e("desktop"), e("both")), false);
  assert.equal(replaces(e("both"), e("desktop", { prop: "margin-left" })), false);
  assert.equal(replaces(e("both", { prop: "display", hide: true }), e("desktop", { prop: "display" })), false);
  assert.equal(replaces(e("both", { scope: "one" }), e("desktop", { scope: "one", index: 1 })), false);
});

test("the browser leaves a sensible part of every screen", async () => {
  const { SCREENS, chromeFor, heightFor } = await import("../facet/editor/screens.js");
  for (const mode in SCREENS) for (const [name, w, tall] of SCREENS[mode]) {
    const { top, bottom } = chromeFor(mode, w), left = heightFor(mode, w) - top - bottom;
    assert.ok(left > tall * 0.7 && left < tall, `${name}: ${left} of ${tall}`);
  }
});

test("written text keeps its lines and loses stray spaces", async () => {
  const { clean, tidy } = await import("../facet/editor/text.js");
  assert.equal(clean("One \n two\n", true), "One\ntwo");
  assert.equal(clean("One\n\ntwo", true), "One\n\ntwo");
  assert.equal(clean("Hear the ", false), "Hear the "); // an element follows
  assert.equal(tidy("a\n   b"), "a b");
});

test("numbers beside the page keep round steps", async () => {
  const { stepFor } = await import("../facet/editor/zoom.js");
  assert.equal(stepFor(0.36, 60), 200);
  assert.equal(stepFor(0.36, 120), 500);
  assert.equal(stepFor(4, 60), 20);
});

test("every file of the editor can be read", async () => {
  // The production build leaves the editor out, so it does not notice a mistake there.
  const { readdirSync } = await import("node:fs"), { spawnSync } = await import("node:child_process"), { fileURLToPath } = await import("node:url");
  const dir = fileURLToPath(new URL("../facet/editor/", import.meta.url));
  for (const f of readdirSync(dir, { recursive: true }).filter((n) => n.endsWith(".js"))) {
    const r = spawnSync(process.execPath, ["--check", dir + f], { encoding: "utf8" });
    assert.equal(r.status, 0, `${f}\n${r.stderr}`);
  }
});

test("the selected element comes into the middle and the page leaves no gap", async () => {
  const { middle } = await import("../facet/editor/zoom.js");
  assert.equal(middle(1000, 100, 3000, 800), -650);
  assert.equal(middle(20, 100, 3000, 800), 0);
  assert.equal(middle(2900, 100, 3000, 800), -2200);
  assert.equal(middle(300, 100, 500, 800), 0);
});

test("every value of the look is used, and every rule has a line of its own", async () => {
  const { CSS_TEXT, TOKENS } = await import("../facet/editor/style.js");
  const names = [...TOKENS.matchAll(/^(--[\w-]+):.+;$/gm)].map((m) => m[1]);
  assert.ok(names.length > 20);
  for (const n of names) assert.ok(CSS_TEXT.includes(`var(${n})`), `${n} is not used`);
  const source = fs.readFileSync("facet/editor/style.js", "utf8").split("\n").filter((l) => /^[.a-z][^{=]*\{/i.test(l) && !/^(export|import|const)/.test(l));
  for (const line of source) { const text = line.replace(/\$\{[^]*?\)?\}/g, ""); assert.equal(text.split("{").length, 2, line.slice(0, 80)); }
});

test("the map in ARCHITECTURE.md names every file of the editor, and no file that is gone", () => {
  const dir = "facet/editor/", text = fs.readFileSync("docs/ARCHITECTURE.md", "utf8");
  const table = text.slice(text.indexOf("\n## Editor\n")).split("\n## ")[1];
  const named = new Set([...table.matchAll(/^\| ([^|]+) \|/gm)].flatMap((m) => [...m[1].matchAll(/`([\w/.-]+(?:\.js|\/))`/g)].map((x) => x[1])));
  const files = fs.readdirSync(dir, { recursive: true }).map((f) => String(f).split(path.sep).join("/")).filter((f) => f.endsWith(".js"));
  // The engines are described together. Each panel has a line of its own.
  assert.deepEqual(files.filter((f) => !named.has(f) && !f.startsWith("engines/")), [], "add a line to the Editor table in docs/ARCHITECTURE.md");
  assert.deepEqual([...named].filter((f) => !fs.existsSync(dir + f)), [], "these are in the map but not in the editor");
});

test("a dragged element keeps its own translate", async () => {
  const { placeOf } = await import("../facet/editor/canvas.js");
  assert.equal(placeOf("none", "12px -8px").translate, "12px -8px");
  assert.equal(placeOf("-50%", "12px -8px").translate, "calc(-50% + 12px) -8px");
  assert.equal(placeOf("-50% calc(1px + 2%)", "12px -8px").translate, "calc(-50% + 12px) calc(calc(1px + 2%) + -8px)");
  const at = placeOf("relative 10px 0px", "12px -8px"); // GSAP would keep a translate for itself
  assert.deepEqual([at.position, at.left, at.top, at.translate], ["relative", "22px", "-8px", undefined]);
});

test("on the canvas copies go together only inside their own parents", async () => {
  const { together } = await import("../facet/editor/canvas.js");
  const up = (tw) => ({ dataset: { tw } }), at = (parentElement) => ({ parentElement });
  const row = up("a:1:1"), cards = [at(row), at(row)], titles = [at(up("c:1:1")), at(up("c:1:1"))], buttons = [at(up("a:1:1")), at(up("b:1:1"))];
  assert.equal(together(cards[0], cards), false);
  assert.equal(together(titles[0], titles), true);
  assert.equal(together(buttons[0], buttons), false);
});

test("a dragged element sticks to the closest edge or middle", async () => {
  const { stick } = await import("../facet/editor/canvas.js");
  const o = [{ at: 100, long: 200, away: 0 }];
  assert.equal(stick([104, 50], o, 6).by, -4); // left to left
  assert.equal(stick([247, 50], o, 6).by, 3); // right to right
  assert.equal(stick([177, 50], o, 6).by, -2); // middle to middle
  assert.equal(stick([130, 50], o, 6), null);
});

test("the check counts the edge that moved least", async () => {
  const { way, far } = await import("../facet/editor/compare.js");
  assert.deepEqual(way({ x: 0, y: 0, w: 100, h: 20 }, { x: 12, y: -30, w: 100, h: 20 }), { x: 12, y: -30 });
  assert.equal(far(way({ x: 100, y: 0, w: 100, h: 20 }, { x: 80, y: 0, w: 120, h: 20 })), 0); // longer, still on the right edge
});

test("distances go to the closest neighbour, or to the edge of the block", async () => {
  const { gapsTo } = await import("../facet/editor/canvas.js");
  const box = (x, y, w, h) => ({ x, y, w, h }), list = gapsTo(box(100, 100, 50, 20), [box(0, 90, 60, 40), box(20, 90, 60, 40), box(100, 150, 50, 10)], box(0, 0, 300, 400));
  assert.deepEqual(list.map((d) => [d.side, d.px]), [["left", 20], ["right", 150], ["top", 100], ["bottom", 30]]);
});

test("a drag is quick by the way it went lately", async () => {
  const { pace } = await import("../facet/editor/canvas.js");
  assert.equal(pace([[0, 0, 0], [100, 30, 0], [200, 30, 40]], 200), 70);
  assert.equal(pace([[0, 0, 0], [900, 300, 0], [1000, 302, 0]], 1000), 2); // quick before, slow now
});

test("changes made together are one step for undo", async () => {
  const state = await import("../facet/editor/state.js");
  const move = (tw) => ({ kind: "move", key: `m|${tw}|all|both`, tw, prop: "moved", from: "0px 0px", to: "5px 0px" }), before = state.all().length;
  state.together(() => { state.put(move("a")); state.put(move("b")); });
  assert.equal(state.all().length, before + 2);
  state.undo();
  assert.equal(state.all().length, before);
});

test("components stand in groups of any depth, and a group of one is left out", async () => {
  const { nest, byFolder } = await import("../facet/nest.mjs");
  const tree = nest([{ name: "Value text", group: "Value/Colours" }, { name: "Value size", group: "Value/Type/Size" }, { name: "Value size small", group: "Value/Type/Size" }, { name: "Value face", group: "Value/Type" }, { name: "Card", group: "Cards" }]);
  const show = (k) => (k.kids ? { [`${k.name} ${k.n}`]: k.kids.map(show) } : k.short);
  assert.deepEqual(tree.map(show), [{ "Value 4": ["text", { "Type 3": [{ "Size 2": ["size", "size small"] }, "face"] }] }, "Card"]);
  assert.deepEqual(nest([{ name: "A", group: "Walks/Small" }, { name: "B", group: "Walks/Small" }]).map(show), [{ "Walks 2": ["A", "B"] }]);
  assert.deepEqual(byFolder(["src/ui/Card.tsx", "src/ui/forms/text-inputs/Text.tsx"]), ["", "Forms/Text inputs"]);
  assert.deepEqual(byFolder(["a/B.tsx"]), [""]);
});
