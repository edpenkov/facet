// History of the site: every Apply is a step, steps grow into branches. All of it is done by this program, no AI.
//   .facet/history/log.json        the steps: what was asked for and which files changed
//   .facet/history/files/<hash>.gz each version of a file once
//   ~/FACET/<site>/                old pictures, outside the project. "pictures" in facet.config.json sets another folder
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { createHash } from "node:crypto";
import * as store from "./store.mjs";
import { load as settings } from "./config.mjs";
import { merge } from "./merge.mjs";

const TEXT = /\.(jsx?|tsx?|mjs|cjs|css|scss|sass|less|json|mdx?|html|svg|txt|ya?ml|lock)$/i, PICTURE = /\.(png|jpe?g|webp|avif|gif|ico|woff2?|ttf|otf|mp4|webm)$/i;
const MOST = 2e6, HEAVY = 1e8; // bytes: a longer text, or a picture of this size, is left out
const dir = (root) => path.join(store.dirFor(root), "history");
const hash = (x) => createHash("sha1").update(x).digest("hex").slice(0, 20);
const has = (f) => fs.existsSync(f);
function write(f, data) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(`${f}.tmp`, data); fs.renameSync(`${f}.tmp`, f); }

export function pictures(root) {
  let own; try { own = settings(root).pictures; } catch {}
  if (own) return path.resolve(root, own.replace(/^~(?=\/|$)/, os.homedir()));
  return path.join(os.homedir(), "FACET", `${path.basename(root)}-${hash(root).slice(0, 4)}`);
}
function read(root) {
  const f = path.join(dir(root), "log.json");
  return { at: null, nodes: [], picks: {}, trial: null, ...(has(f) && JSON.parse(fs.readFileSync(f, "utf8"))) };
}
const save = (root, log) => write(path.join(dir(root), "log.json"), JSON.stringify(log));

/* Files. A version of one is null (no such file), { text } or { picture: name in the folder }. */
/** Secrets (.env) and everything else that starts with a dot stay out, and so does the copy of FACET itself. */
function walk(root) {
  const out = [], copy = has(path.join(root, "facet", "version.json")), ignore = path.join(root, ".gitignore");
  const skip = new Set(["node_modules", ...(has(ignore) ? fs.readFileSync(ignore, "utf8").split("\n").map((l) => l.trim().replace(/^\/|\/$/g, "")).filter((l) => /^[\w.-]+$/.test(l)) : [])]); // plain names are enough here
  const go = (at) => {
    for (const d of fs.readdirSync(path.join(root, at), { withFileTypes: true })) {
      const f = at ? `${at}/${d.name}` : d.name;
      if (d.name.startsWith(".") || skip.has(d.name) || f === "next-env.d.ts" || f === "facet/generated" || (copy && f === "facet") || /^(out|dist|build|coverage)$/.test(f)) continue;
      if (d.isDirectory()) go(f); else if (d.isFile() && (TEXT.test(f) || PICTURE.test(f))) out.push(f);
    }
  };
  go("");
  return out;
}
const isPicture = (f) => PICTURE.test(f);
const same = (a, b) => (a === null || b === null ? a === b : a.text !== undefined ? a.text === b.text : a.picture === b.picture);
function keepPicture(root, from, f) {
  const name = `${hash(fs.readFileSync(from))}${path.extname(f).toLowerCase()}`, to = path.join(pictures(root), name);
  if (!has(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, `${to}.tmp`, fs.constants.COPYFILE_FICLONE); fs.renameSync(`${to}.tmp`, to); }
  return { picture: name };
}
function onDisk(root, f) {
  const full = path.join(root, f);
  return !has(full) ? null : isPicture(f) ? keepPicture(root, full, f) : { text: fs.readFileSync(full, "utf8") };
}
/** A short name for a version, and back. */
function pack(root, v) {
  if (v === null) return null;
  if (v.picture) return `picture:${v.picture}`;
  const id = hash(v.text), f = path.join(dir(root), "files", `${id}.gz`);
  if (!has(f)) write(f, zlib.gzipSync(v.text, { level: 9 }));
  return id;
}
function unpack(root, id) {
  if (id === null) return null;
  if (id.startsWith("picture:")) return { picture: id.slice(8) };
  const f = path.join(dir(root), "files", `${id}.gz`);
  if (!has(f)) throw new Error("A saved file is missing in .facet/history/files.");
  return { text: zlib.gunzipSync(fs.readFileSync(f)).toString("utf8") };
}
function put(root, f, v) {
  const full = path.join(root, f);
  if (v === null) return fs.rmSync(full, { force: true });
  fs.mkdirSync(path.dirname(full), { recursive: true });
  if (v.picture) fs.copyFileSync(path.join(pictures(root), v.picture), full); else fs.writeFileSync(full, v.text);
}

/* Saving a step */
const snapshot = (root, id) => path.join(dir(root), `before-${id}.gz`), aside = (root, id) => path.join(pictures(root), `before-${id}`);
const stamp = (s) => `${s.size} ${s.mtimeMs}`;
function forget(root, id) { fs.rmSync(snapshot(root, id), { force: true }); fs.rmSync(aside(root, id), { recursive: true, force: true }); try { fs.rmdirSync(pictures(root)); fs.rmdirSync(path.join(os.homedir(), "FACET")); } catch {} } // only when empty

/** Before the code is touched: remember how everything is. */
export function begin(root, id) {
  if (read(root).trial) keep(root);
  if (has(dir(root))) for (const f of fs.readdirSync(dir(root))) if (/^before-/.test(f) && Date.now() - fs.statSync(path.join(dir(root), f)).mtimeMs > 864e5) forget(root, f.slice(7, -3)); // an Apply that never ended
  const texts = {}, seen = {};
  for (const f of walk(root)) {
    const full = path.join(root, f), s = fs.statSync(full);
    if (isPicture(f)) {
      if (s.size > HEAVY) continue;
      seen[f] = stamp(s);
      const to = path.join(aside(root, id), f);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(full, to, fs.constants.COPYFILE_FICLONE); // takes no space where the disk can share it
    } else if (s.size <= MOST) texts[f] = fs.readFileSync(full, "utf8");
  }
  write(snapshot(root, id), zlib.gzipSync(JSON.stringify({ texts, seen }), { level: 1 }));
}

const cut = (x, n = 80) => { const s = String(x ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
/** What was asked for, short: enough to read in the list. */
const brief = (edits = []) => edits.filter((e) => e.changes).map((e) => ({
  name: e.component || e.tag, ...(e.text && { text: cut(e.text, 40) }), ...(e.screen !== "both" && { screen: e.applyTo || e.screen }), ...(e.scope === "one" && { only: e.instance }),
  changes: Object.entries(e.changes).map(([prop, c]) => [prop, cut(c.from), cut(c.to)]),
}));

/** After the code was written: what is different now is the new step. Returns it, or null when no file changed. */
export function record(root, batch, name) {
  if (!has(snapshot(root, batch.id))) return null;
  const { texts, seen } = JSON.parse(zlib.gunzipSync(fs.readFileSync(snapshot(root, batch.id)))), files = {}, left = new Set([...Object.keys(texts), ...Object.keys(seen)]);
  const changed = (f, before, after) => { if (!same(before, after)) files[f] = [pack(root, before), pack(root, after)]; };
  for (const f of walk(root)) {
    const full = path.join(root, f), s = fs.statSync(full), old = left.delete(f);
    if (isPicture(f)) { if (s.size <= HEAVY && !(old && seen[f] === stamp(s))) changed(f, old ? keepPicture(root, path.join(aside(root, batch.id), f), f) : null, onDisk(root, f)); }
    else if (s.size <= MOST) changed(f, old ? { text: texts[f] } : null, onDisk(root, f));
  }
  for (const f of left) if (!has(path.join(root, f))) changed(f, f in texts ? { text: texts[f] } : keepPicture(root, path.join(aside(root, batch.id), f), f), null);
  forget(root, batch.id);
  if (!Object.keys(files).length) return null;
  const log = read(root), node = { id: batch.id, parent: log.at, time: Date.now(), name: cut(name || "Changes", 160), page: batch.page?.path, edits: brief(batch.edits), files };
  log.nodes.push(node); log.at = node.id;
  save(root, log);
  return node;
}

/* Going to a step and joining a branch */
const find = (log, id) => { const n = log.nodes.find((x) => x.id === id); if (!n) throw new Error("There is no such step."); return n; };
/** From a step back to the first one. */
const chain = (log, id) => { const out = []; for (let n = id && find(log, id); n; n = n.parent && find(log, n.parent)) out.push(n); return out; };
/** All steps whose changes a step has in it, joined ones too. */
function reach(log, id, got = new Set()) { for (const n of chain(log, id)) { if (got.has(n.id)) continue; got.add(n.id); if (n.joined) reach(log, n.joined, got); } return got; }
const forward = (n) => Object.entries(n.files).map(([file, [from, to]]) => ({ file, from, to }));
const backward = (n) => forward(n).map((c) => ({ file: c.file, from: c.to, to: c.from }));

function route(log, id) {
  const there = chain(log, id), here = chain(log, log.at), ids = new Set(there.map((n) => n.id)), mine = new Set(here.map((n) => n.id));
  return [...here.filter((n) => !ids.has(n.id)).flatMap(backward), ...there.filter((n) => !mine.has(n.id)).reverse().flatMap(forward)];
}
function missing(log, id) { const got = reach(log, log.at); return chain(log, id).filter((n) => !got.has(n.id)).reverse().flatMap(forward); }
/** Changes of a file that follow each other become one, so nothing is asked about a value in between. */
function squash(list) {
  const out = [];
  for (const c of list) { const last = out.findLast((x) => x.file === c.file); if (last && last.to === c.from) last.to = c.to; else out.push({ ...c }); }
  return out.filter((c) => c.from !== c.to);
}

/** Puts the changes on top of the code as it is now, so what was written by hand since stays. Only what clashes is asked. */
function work(root, list, start, picks) {
  const now = new Map(), asks = [];
  for (const { file, from, to } of squash(list)) {
    if (!now.has(file)) now.set(file, start(file));
    const mine = now.get(file), base = unpack(root, from), next = unpack(root, to);
    const ask = (a) => { const key = hash(JSON.stringify([file, a.base, a.left, a.right])), pick = picks[key] || "now"; asks.push({ key, file, line: a.line, pick, now: a.left, step: a.right }); return pick === "now" ? a.left : a.right; };
    if (same(mine, next) || same(base, next)) continue;
    if (same(mine, base)) now.set(file, next);
    else if (mine?.text !== undefined && base?.text !== undefined && next?.text !== undefined) now.set(file, { text: merge(base.text, mine.text, next.text, ask) });
    else { // a picture, or a file that one side has and the other has not
      const say = (v, words) => (v === null ? "Without this file" : words);
      ask({ base: from, left: say(mine, "The file as it is now"), right: say(next, "The file from the step") });
      now.set(file, asks.at(-1).pick === "now" ? mine : next);
    }
  }
  for (const [f, v] of now) if (v?.picture && !has(path.join(pictures(root), v.picture))) throw new Error(`An old picture for ${f} is not in ${pictures(root)}.`);
  return { now, asks };
}

const busy = (root) => store.list(root).some((b) => /working|question/.test(b.status) && Date.now() - (b.startedAt || 0) < 18e5);
function free(root) {
  if (busy(root)) throw new Error("Claude is writing a change. Wait until it is done.");
  const log = read(root);
  if (log.trial) throw new Error("First finish what is open in the history.");
  return log;
}
const changesFor = (log, t) => (t.kind === "go" ? route(log, t.id) : missing(log, t.id));

function commit(root, log, t, back, now) {
  if (t.kind === "go") log.at = t.id;
  else {
    const files = {};
    for (const [f, v] of now) if (!same(back(f), v)) files[f] = [pack(root, back(f)), pack(root, v)];
    const from = find(log, t.id), id = `j-${Date.now().toString(36)}`;
    log.nodes.push({ id, parent: log.at, joined: from.id, time: Date.now(), name: `Joined: ${from.name}`, page: from.page, edits: [], files });
    log.at = id;
  }
  log.trial = null;
  save(root, log);
}

/** kind "go": the site as it was at this step, null is before the first one. kind "join": what this branch has and the current one has not. Writes at once. If something clashes, it stays a trial until keep or cancel. */
export function start(root, kind, id) {
  const log = free(root), t = { kind, id };
  if (kind === "join" && !missing(log, id).length) throw new Error("Everything from this step is already here.");
  const was = new Map(), first = (f) => { was.set(f, onDisk(root, f)); return was.get(f); };
  const { now, asks } = work(root, changesFor(log, t), first, log.picks);
  if (asks.length) {
    // Kept first: if something fails half way, cancel still brings all back.
    log.trial = { ...t, picks: Object.fromEntries(asks.map((a) => [a.key, a.pick])), asks, back: Object.fromEntries([...was].map(([f, v]) => [f, pack(root, v)])), wrote: Object.fromEntries([...now].map(([f, v]) => [f, pack(root, v)])) };
    save(root, log);
  }
  for (const [f, v] of now) if (!same(was.get(f), v)) put(root, f, v);
  if (!asks.length) commit(root, log, t, (f) => was.get(f), now);
  return view(root);
}
const open = (root) => { const log = read(root); if (!log.trial) throw new Error("Nothing is open in the history."); return log; };
const touched = (root, t) => Object.keys(t.wrote).filter((f) => pack(root, onDisk(root, f)) !== t.wrote[f]);

/** side: "now" or "step". The page shows it at once. */
export function pick(root, key, side) {
  const log = open(root), t = log.trial;
  if (touched(root, t).length) throw new Error(`The code was changed meanwhile: ${touched(root, t).join(", ")}. Press Keep or Cancel.`);
  t.picks[key] = side === "step" ? "step" : "now";
  const { now, asks } = work(root, changesFor(log, t), (f) => unpack(root, t.back[f]), t.picks), old = t.wrote;
  t.asks = asks; t.wrote = Object.fromEntries([...now].map(([f, v]) => [f, pack(root, v)]));
  save(root, log);
  for (const [f, v] of now) if (old[f] !== t.wrote[f]) put(root, f, v);
  return view(root);
}
/** The answers are remembered, the same thing is not asked twice. */
export function keep(root) {
  const log = open(root), t = log.trial;
  for (const a of t.asks) log.picks[a.key] = a.pick;
  commit(root, log, t, (f) => unpack(root, t.back[f]), new Map(Object.keys(t.wrote).map((f) => [f, onDisk(root, f)])));
  return view(root);
}
export function cancel(root) {
  const log = open(root), t = log.trial, own = touched(root, t);
  for (const f of Object.keys(t.wrote)) if (!own.includes(f) && t.back[f] !== t.wrote[f]) put(root, f, unpack(root, t.back[f]));
  log.trial = null;
  save(root, log);
  return { ...view(root), ...(own.length && { left: own }) };
}

/** What the editor needs to draw the list. */
export function view(root) {
  const { at, nodes, trial } = read(root), got = reach({ nodes }, at);
  return { at, trial: trial && { kind: trial.kind, id: trial.id, asks: trial.asks }, nodes: nodes.map(({ files, ...n }) => ({ ...n, files: Object.keys(files), has: got.has(n.id) })) };
}
