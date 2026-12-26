// The design system of the editor itself: plain files from ui/, and the editor's own modules next to them. Only while developing this repository.
import fs from "node:fs/promises";
import path from "node:path";

const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css" };

export async function GET(_req: Request, { params }: { params: Promise<{ file?: string[] }> }) {
  const off = () => new Response("Not found", { status: 404 });
  if (process.env.NODE_ENV !== "development") return off();
  const { file = ["index.html"] } = await params, name = file.join("/");
  const from = /^facet\/((editor|generated)\/|nest\.mjs$)/.test(name) ? name : `ui/${name}`, type = TYPES[path.extname(name)];
  if (!type || file.some((x) => x.startsWith("."))) return off();
  try {
    const body = await fs.readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), from), "utf8");
    return new Response(body, { headers: { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" } });
  } catch { return off(); }
}
