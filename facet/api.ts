// Browser side of the inbox. Dev only, same origin only.
import * as store from "./store.mjs";
import * as history from "./history.mjs";

const root = process.cwd();
const off = () => new Response("Not found", { status: 404 });
const dev = process.env.NODE_ENV === "development";

export async function GET(req: Request) {
  if (!dev) return off();
  const ask = new URL(req.url).searchParams, id = ask.get("id");
  if (ask.has("history")) return Response.json(history.view(root));
  return Response.json({ agent: store.agentAlive(root), batch: id ? store.load(root, id) : null });
}

export async function POST(req: Request) {
  if (!dev) return off();
  // A random website must not be able to queue instructions for your agent.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host") || !req.headers.get("content-type")?.includes("application/json")) {
    return new Response("Forbidden", { status: 403 });
  }
  const body = await req.json();
  if (body.history) {
    const { history: what, id = null, key, side } = body;
    try {
      const done = what === "go" || what === "join" ? history.start(root, what, id) : what === "pick" ? history.pick(root, key, side) : what === "keep" ? history.keep(root) : what === "cancel" ? history.cancel(root) : null;
      return done ? Response.json(done) : new Response("Unknown action", { status: 400 });
    } catch (e) { return Response.json({ error: (e as Error).message }, { status: 409 }); }
  }
  if (body.answer !== undefined) return Response.json(store.update(root, body.id, { answer: String(body.answer) }));
  if (!Array.isArray(body.edits) || (!body.edits.length && !body.note)) return new Response("No edits", { status: 400 });
  return Response.json(store.create(root, body));
}
