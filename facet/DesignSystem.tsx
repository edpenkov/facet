import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { load } from "./config.mjs";
import { registry, type Entry } from "./generated/registry";
import { nest } from "./nest.mjs";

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

type Kid = Entry & { path?: string; kids?: Kid[] };

/** A group is a section with its name, and may have groups inside. data-twg gives the list of components in the editor the same groups. */
function Part({ of: k, depth }: { of: Kid; depth: number }) {
  if (!k.kids) return <Item r={k} />;
  return (
    <section data-twg={k.name} style={{ display: "grid", gap: 40 }}>
      <p role="heading" aria-level={Math.min(depth + 2, 6)} style={{ fontSize: Math.max(16, 26 - depth * 4), fontWeight: 600, margin: 0, paddingBottom: 12, borderBottom: "1px solid #8883" }}>{k.name}</p>
      {k.kids.map((x) => <Part key={x.path || x.name} of={x} depth={depth + 1} />)}
    </section>
  );
}

function Item({ r }: { r: Entry }) {
  return (
    <section id={r.name} style={{ display: "grid", gap: 20 }}>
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
  );
}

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
      {(only ? items : (nest(items) as Kid[])).map((k: Kid) => <Part key={k.path || k.name} of={k} depth={0} />)}
    </main>
  );
}
