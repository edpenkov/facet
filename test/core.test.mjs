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
