// One easing vocabulary for every engine. Add a family here and it appears in the timeline.
export const FAMILIES = {
  Sine: { gsap: "sine", in: [0.12, 0, 0.39, 0], out: [0.61, 1, 0.88, 1], inOut: [0.37, 0, 0.63, 1] },
  Quad: { gsap: "power1", in: [0.11, 0, 0.5, 0], out: [0.5, 1, 0.89, 1], inOut: [0.45, 0, 0.55, 1] },
  Cubic: { gsap: "power2", in: [0.32, 0, 0.67, 0], out: [0.33, 1, 0.68, 1], inOut: [0.65, 0, 0.35, 1] },
  Quart: { gsap: "power3", in: [0.5, 0, 0.75, 0], out: [0.25, 1, 0.5, 1], inOut: [0.76, 0, 0.24, 1] },
  Quint: { gsap: "power4", in: [0.64, 0, 0.78, 0], out: [0.22, 1, 0.36, 1], inOut: [0.83, 0, 0.17, 1] },
  Expo: { gsap: "expo", in: [0.7, 0, 0.84, 0], out: [0.16, 1, 0.3, 1], inOut: [0.87, 0, 0.13, 1] },
  Circ: { gsap: "circ", in: [0.55, 0, 1, 0.45], out: [0, 0.55, 0.45, 1], inOut: [0.85, 0, 0.15, 1] },
  Back: { gsap: "back", in: [0.36, 0, 0.66, -0.56], out: [0.34, 1.56, 0.64, 1], inOut: [0.68, -0.6, 0.32, 1.6] },
  Elastic: { gsap: "elastic", only: "gsap" },
  Bounce: { gsap: "bounce", only: "gsap" },
};
const NAMED = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1] };

export const toCss = (p) => `cubic-bezier(${p.map((n) => Math.round(n * 1000) / 1000).join(", ")})`;
const near = (a, b) => a.every((n, i) => Math.abs(n - b[i]) < 0.006);

/** Read any ease value: { family, dir, points } where unknown parts are null. */
export function parse(value) {
  const v = String(value).trim();
  let points = NAMED[v] || null;
  const m = v.match(/^cubic-bezier\(([^)]+)\)$/);
  if (m) points = m[1].split(",").map(Number);
  if (v === "none" || (points && near(points, NAMED.linear))) return { family: "Linear", dir: null, points: NAMED.linear };
  if (points) {
    for (const [family, f] of Object.entries(FAMILIES)) for (const dir of ["in", "out", "inOut"]) if (f[dir] && near(points, f[dir])) return { family, dir, points };
    return { family: "Custom", dir: null, points };
  }
  const g = v.match(/^([a-z]+\d?)(?:\.(inOut|in|out))?(\(.*\))?/);
  const hit = g && Object.entries(FAMILIES).find(([, f]) => f.gsap === g[1]);
  if (hit) { const dir = g[2] || "out"; return { family: hit[0], dir, points: hit[1][dir] || null }; }
  return { family: "Custom", dir: null, points: null };
}
export function build(engine, family, dir) {
  if (family === "Linear") return engine === "gsap" ? "none" : "linear";
  const f = FAMILIES[family];
  return engine === "gsap" ? `${f.gsap}.${dir}` : toCss(f[dir]);
}
export function bezier([x1, y1, x2, y2]) {
  const at = (t, a, b) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) { if (at(t, x1, x2) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return at(t, y1, y2);
  };
}
