// Shared inbox between the browser and Claude Code: one JSON file per batch in .tweak/
import fs from "node:fs";
import path from "node:path";

export const dirFor = (root) => path.join(root, ".tweak");
const safe = (id) => {
  if (!/^[\w-]{1,64}$/.test(String(id))) throw new Error("bad batch id");
  return id;
};
const fileFor = (root, id) => path.join(dirFor(root), `${safe(id)}.json`);

export function save(root, batch) {
  fs.mkdirSync(dirFor(root), { recursive: true });
  const f = fileFor(root, batch.id);
  fs.writeFileSync(`${f}.tmp`, JSON.stringify(batch, null, 2));
  fs.renameSync(`${f}.tmp`, f); // atomic, so nobody reads half a file
  return batch;
}
export function load(root, id) {
  const f = fileFor(root, id);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
}
export function list(root) {
  const d = dirFor(root);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((f) => /^b-[\w-]+\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(path.join(d, f), "utf8")))
    .sort((a, b) => a.createdAt - b.createdAt);
}
export function update(root, id, patch) {
  const b = load(root, id);
  if (!b) throw new Error(`No batch ${id}`);
  return save(root, { ...b, ...patch });
}
export function create(root, body) {
  const id = `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return save(root, { id, createdAt: Date.now(), status: "pending", page: body.page, note: body.note || "", edits: body.edits, question: null, answer: null, summary: null });
}
const beat = (root) => path.join(dirFor(root), "agent.alive");
export function heartbeat(root) {
  fs.mkdirSync(dirFor(root), { recursive: true });
  fs.writeFileSync(beat(root), String(Date.now()));
}
export const agentAlive = (root) => {
  try { return Date.now() - Number(fs.readFileSync(beat(root), "utf8")) < 5000; } catch { return false; }
};
