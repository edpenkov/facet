#!/usr/bin/env node
// Minimal MCP server (stdio, no dependencies). Claude Code starts it from .mcp.json.
import readline from "node:readline";
import * as store from "./store.mjs";
import * as history from "./history.mjs";

// FACET_ROOT: for a chat opened in a folder above the site.
const root = process.env.FACET_ROOT || process.env.CLAUDE_PROJECT_DIR || process.cwd();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WAIT = 8 * 60_000; // below the 10 min limit set in .mcp.json

const tools = [
  { name: "wait_for_edits", description: "Block until the designer presses Apply in the FACET editor, then return the batch of edits. If it returns 'nothing yet', call it again.", inputSchema: { type: "object", properties: {} } },
  { name: "ask_designer", description: "Ask the designer a question inside the editor and wait for the answer. Batch every open question about a batch into ONE call.", inputSchema: { type: "object", properties: { id: { type: "string" }, question: { type: "string" }, options: { type: "array", items: { type: "string" } } }, required: ["id", "question"] } },
  { name: "finish_edits", description: "Mark a batch as done after the source files are changed (or failed, with the reason). The editor then drops its preview and shows the real code.", inputSchema: { type: "object", properties: { id: { type: "string" }, summary: { type: "string", description: "One short sentence for the designer" }, status: { type: "string", enum: ["done", "failed"] } }, required: ["id", "summary"] } },
];

/** The history must never stand in the way of an Apply. */
function quiet(fn) { try { fn(); } catch (e) { process.stderr.write(`FACET history: ${e.message}\n`); } }

async function until(fn) {
  const end = Date.now() + WAIT;
  while (Date.now() < end) {
    store.heartbeat(root);
    const v = fn();
    if (v) return v;
    await sleep(400);
  }
  return null;
}

async function call(name, a = {}) {
  if (name === "wait_for_edits") {
    const b = await until(() => store.list(root).find((x) => x.status === "pending"));
    if (!b) return "Nothing yet. Call wait_for_edits again.";
    store.update(root, b.id, { status: "working", startedAt: Date.now() });
    quiet(() => history.begin(root, b.id));
    return JSON.stringify({ id: b.id, page: b.page, note: b.note, edits: b.edits }, null, 1);
  }
  if (name === "ask_designer") {
    store.update(root, a.id, { status: "question", question: { text: a.question, options: a.options || [] }, answer: null });
    const b = await until(() => { const x = store.load(root, a.id); return x?.answer != null && x; });
    if (!b) return "No answer yet. Pick the safest option, and say so in finish_edits.";
    store.update(root, a.id, { status: "working", question: null });
    return `Designer answered: ${b.answer}`;
  }
  if (name === "finish_edits") {
    quiet(() => history.record(root, store.load(root, a.id), a.summary)); // before "done", so that the editor finds the step
    store.update(root, a.id, { status: a.status || "done", summary: a.summary, question: null });
    return "Saved. Call wait_for_edits for the next batch.";
  }
  throw new Error(`Unknown tool ${name}`);
}

const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
readline.createInterface({ input: process.stdin }).on("line", async (line) => {
  let m;
  try { m = JSON.parse(line); } catch { return; }
  if (m.id === undefined) return; // notification
  try {
    if (m.method === "initialize") return send({ id: m.id, result: { protocolVersion: m.params?.protocolVersion || "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "facet", version: "0.1.0" } } });
    if (m.method === "ping") return send({ id: m.id, result: {} });
    if (m.method === "tools/list") return send({ id: m.id, result: { tools } });
    if (m.method === "tools/call") {
      const text = await call(m.params.name, m.params.arguments);
      return send({ id: m.id, result: { content: [{ type: "text", text }] } });
    }
    send({ id: m.id, error: { code: -32601, message: "Method not found" } });
  } catch (e) {
    send({ id: m.id, result: { isError: true, content: [{ type: "text", text: String(e.message || e) }] } });
  }
}).on("close", () => process.exit(0));
