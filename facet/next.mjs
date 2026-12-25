// next.config wrapper: adds the source-stamping loader in dev and nothing in production.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generate } from "./generate.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

export function withFacet(config = {}) {
  const root = process.cwd();
  generate(root);
  if (process.env.NODE_ENV !== "development") return config;

  const use = { loader: path.join(here, "loader.cjs"), options: { root } };
  const rules = { ...(config.turbopack?.rules || {}) };
  for (const ext of ["tsx", "jsx"]) {
    rules[`*.${ext}`] = { condition: { not: "foreign" }, loaders: [use] };
  }
  return {
    ...config,
    turbopack: { ...config.turbopack, rules },
    webpack(cfg, ctx) {
      cfg.module.rules.push({ test: /\.(tsx|jsx)$/, exclude: /node_modules/, enforce: "pre", use: [use] });
      return config.webpack ? config.webpack(cfg, ctx) : cfg;
    },
  };
}
