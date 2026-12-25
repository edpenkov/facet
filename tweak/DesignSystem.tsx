import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { load } from "./config.mjs";
import { registry } from "./generated/registry";

// Reads tokens straight from the CSS, so the page can never drift from the site.
function tokens() {
  const { tokens: t } = load(process.cwd());
  const file = path.join(/*turbopackIgnore: true*/ process.cwd(), t.file);
  const css = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const get = (kind: string) => [...css.matchAll(new RegExp(`--${kind}-([\\w-]+):\\s*([^;]+);`, "g"))].map((m) => ({ name: m[1], value: m[2] }));
  return { colors: get(t.color), fonts: get(t.font) };
}

const wrap = { padding: "48px clamp(20px, 5vw, 64px)", display: "grid", gap: 56, maxWidth: 1200, margin: "0 auto" };
const label = { fontSize: 13, opacity: 0.65, margin: 0 };

export default function DesignSystem({ only }: { only?: string }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { colors, fonts } = tokens();
  const items = only ? registry.filter((r) => r.name === only) : registry;
  return (
    <main style={wrap}>
      {!only && (
        <section style={{ display: "grid", gap: 20 }}>
          <h1 style={{ fontSize: 32, fontWeight: 600, margin: 0 }}>Design system</h1>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12 }}>
            {colors.map((c) => (
              <div key={c.name}>
                <div style={{ background: c.value, height: 72, borderRadius: 10, boxShadow: "inset 0 0 0 1px #0001" }} />
                <p style={{ margin: "8px 0 0", fontSize: 14 }}>{c.name}</p>
                <p style={label}>{c.value}</p>
              </div>
            ))}
          </div>
          {fonts.map((f) => <p key={f.name} style={{ fontFamily: f.value, fontSize: 28, margin: 0 }}>{f.value.split(",")[0].replace(/"/g, "")}</p>)}
        </section>
      )}
      {items.map((r) => (
        <section key={r.name} id={r.name} style={{ display: "grid", gap: 20 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>{r.name}</h2>
            <p style={label}>{r.file}</p>
          </div>
          {r.examples
            ? Object.entries(r.examples).map(([name, node]) => (
                <div key={name} style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 420 }}><p style={label}>{name}</p>{node}</div>
              ))
            : <p style={label}>No example yet. Ask Claude Code: add {r.file.replace(/\.[jt]sx$/, "")}.examples.tsx for {r.name}.</p>}
        </section>
      ))}
    </main>
  );
}
