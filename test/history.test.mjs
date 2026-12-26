import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as store from "../facet/store.mjs";
import * as history from "../facet/history.mjs";
import { merge } from "../facet/merge.mjs";

function site(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "facet-history-"));
  const put = (f, text) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), text); };
  const get = (f) => (fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), "utf8") : null);
  for (const [f, t] of Object.entries({ "facet.config.json": `{"pictures":".facet/old"}`, ...files })) put(f, t);
  /** One Apply, the way mcp.mjs does it. */
  const step = (name, change) => { const b = store.create(root, { page: { path: "/" }, edits: [{ tag: "h1", screen: "both", changes: { "font-size": { from: "1px", to: "2px" } } }] }); history.begin(root, b.id); for (const [f, t] of Object.entries(change)) t === null ? fs.rmSync(path.join(root, f)) : put(f, t); return history.record(root, b, name)?.id; };
  return { root, put, get, step };
}
const never = () => assert.fail("nothing to ask here");
const LINE = `<h1 className="text-lg mt-4">Hi</h1>`;

test("merge takes what only one side changed, also within one line", () => {
  assert.equal(merge("a\nb\nc", "A\nb\nc", "a\nb\nC", never), "A\nb\nC");
  assert.equal(merge(LINE, LINE.replace("text-lg", "text-xl"), LINE.replace("mt-4", "mt-8"), never), `<h1 className="text-xl mt-8">Hi</h1>`);
  assert.equal(merge(LINE, LINE.replace("mt-4", "mt-4 pb-2"), LINE.replace("mt-4", "mt-4 font-bold"), never), `<h1 className="text-lg mt-4 pb-2 font-bold">Hi</h1>`);
  assert.equal(merge("a{\n}", "a{\n  color: red;\n}", "a{\n  margin: 0;\n}", never), "a{\n  color: red;\n  margin: 0;\n}");
  assert.equal(merge("a", "a\nb", "a\nb", never), "a\nb");
});
test("merge asks about one value with two answers, and about a block that both rewrote", () => {
  const asks = [], ask = (side) => (a) => (asks.push(a), a[side]);
  assert.equal(merge(LINE, LINE.replace("text-lg", "text-xl"), LINE.replace("text-lg", "text-sm"), ask("right")), LINE.replace("text-lg", "text-sm"));
  assert.deepEqual([asks[0].left, asks[0].right, asks[0].line], ["text-xl", "text-sm", 1]);
  assert.equal(merge("a\nb\nc", "a\nx\ny\nc", "a\nc", ask("right")), "a\nc");
  assert.equal(merge("a\nb\nc", "a\nx\ny\nc", "a\nc", ask("left")), "a\nx\ny\nc");
});
test("every Apply is a step, and going back and forth gives the files exactly", () => {
  const s = site({ "a.css": "one\n", "b.css": "same\n", ".env": "SECRET=1", "p.png": "old" });
  const one = s.step("First", { "a.css": "two\n", "new.css": "n\n", "p.png": "new" }), two = s.step("Second", { "a.css": "three\n", "b.css": null });
  assert.equal(s.step("Nothing", {}), undefined);
  assert.deepEqual(history.view(s.root).nodes.map((n) => [n.name, n.parent, n.files.sort()]), [["First", null, ["a.css", "new.css", "p.png"]], ["Second", one, ["a.css", "b.css"]]]);
  history.start(s.root, "go", null);
  assert.deepEqual(["a.css", "b.css", "new.css", "p.png"].map(s.get), ["one\n", "same\n", null, "old"]);
  assert.equal(history.start(s.root, "go", two).at, two);
  assert.deepEqual(["a.css", "b.css", "new.css", "p.png"].map(s.get), ["three\n", null, "n\n", "new"]);
  assert.doesNotMatch(JSON.stringify(history.view(s.root)), /env/);
  assert.deepEqual(fs.readdirSync(path.join(s.root, ".facet/history")).sort(), ["files", "log.json"]);
});
test("code written by hand between the steps stays", () => {
  const s = site({ "a.css": "one\nmid\nend\n" });
  const one = s.step("First", { "a.css": "two\nmid\nend\n" });
  s.put("a.css", "two\nmid\nby hand\n");
  history.start(s.root, "go", null);
  assert.equal(s.get("a.css"), "one\nmid\nby hand\n");
  history.start(s.root, "go", one);
  assert.equal(s.get("a.css"), "two\nmid\nby hand\n");
});
test("a step made after going back starts a branch, and joining asks only what clashes, once", () => {
  const s = site({ "a.tsx": LINE });
  const left = s.step("Left", { "a.tsx": LINE.replace("text-lg", "text-xl").replace("mt-4", "mt-8") });
  history.start(s.root, "go", null);
  const right = s.step("Right", { "a.tsx": LINE.replace("text-lg", "text-sm") });
  assert.equal(history.view(s.root).nodes[1].parent, null);
  let v = history.start(s.root, "join", left);
  assert.deepEqual(v.trial.asks.map((a) => [a.now, a.step, a.pick]), [["text-sm", "text-xl", "now"]]);
  assert.equal(s.get("a.tsx"), `<h1 className="text-sm mt-8">Hi</h1>`);
  history.pick(s.root, v.trial.asks[0].key, "step");
  assert.equal(s.get("a.tsx"), `<h1 className="text-xl mt-8">Hi</h1>`);
  history.cancel(s.root);
  assert.equal(s.get("a.tsx"), LINE.replace("text-lg", "text-sm"));
  v = history.start(s.root, "join", left);
  history.pick(s.root, v.trial.asks[0].key, "step");
  v = history.keep(s.root);
  assert.deepEqual([v.trial, v.nodes.at(-1).parent, v.nodes.at(-1).joined, v.nodes.every((n) => n.has)], [null, right, left, true]);
  assert.throws(() => history.start(s.root, "join", left), /already here/);
  history.start(s.root, "go", right);
  assert.equal(s.get("a.tsx"), LINE.replace("text-lg", "text-sm"));
  assert.equal(history.start(s.root, "join", left).trial.asks[0].pick, "step"); // the answer is remembered
});
test("nothing is touched while Claude writes", () => {
  const s = site({ "a.css": "one" }), one = s.step("First", { "a.css": "two" });
  const b = store.create(s.root, { edits: [] });
  store.update(s.root, b.id, { status: "working", startedAt: Date.now() });
  assert.throws(() => history.start(s.root, "go", null), /writing/);
  assert.equal(history.view(s.root).at, one);
});
test("branches stand next to each other, the current one first", async () => {
  const { lanes } = await import("../facet/editor/lanes.js");
  const n = (id, parent) => ({ id, parent });
  assert.deepEqual(lanes([n("a", null), n("b", "a"), n("c", "a")], "c"), [
    { id: "c", lane: 0, up: [], down: [0], forks: [] },
    { id: "b", lane: 1, up: [0], down: [0, 1], forks: [] },
    { id: "a", lane: 0, up: [0, 1], down: [0], forks: [1] },
    { id: null, lane: 0, up: [0], down: [], forks: [] },
  ]);
  assert.deepEqual(lanes([n("a", null), n("b", null)], null).map((r) => [r.id, r.lane, r.forks]), [["b", 0, []], ["a", 1, []], [null, 0, [1]]]);
});
test("the server for Claude Code saves a step by itself", async () => {
  const { spawn } = await import("node:child_process");
  const s = site({ "a.css": "one" }), b = store.create(s.root, { page: { path: "/x" }, edits: [{ tag: "h1", screen: "both", changes: { color: { from: "red", to: "blue" } } }] });
  const p = spawn(process.execPath, [path.join(import.meta.dirname, "../facet/mcp.mjs")], { env: { ...process.env, FACET_ROOT: s.root } });
  const call = (name, args = {}) => new Promise((done) => { p.stdout.once("data", (d) => done(JSON.parse(d).result.content[0].text)); p.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } })}\n`); });
  assert.equal(JSON.parse(await call("wait_for_edits")).id, b.id);
  s.put("a.css", "two");
  await call("finish_edits", { id: b.id, summary: "Blue title" });
  p.kill();
  const { at, nodes } = history.view(s.root);
  assert.deepEqual([at, nodes[0].name, nodes[0].page, nodes[0].files, nodes[0].edits[0].changes], [b.id, "Blue title", "/x", ["a.css"], [["color", "red", "blue"]]]);
});
