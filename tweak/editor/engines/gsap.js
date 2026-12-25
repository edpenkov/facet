// GSAP tweens and timelines. Start, duration and ease are changed on the live tween.
import * as state from "../state.js";
import { frame } from "../frame.js";
import { describe, same } from "../target.js";
import { parse, bezier } from "./ease.js";

const meta = new WeakMap(); // tween -> { sig, original }
const api = () => frame.win?.__tweakGsap;

const clean = (vars) => Object.fromEntries(Object.entries(vars).filter(([k, v]) => (k === "stagger" && typeof v === "object") || ["number", "string", "boolean"].includes(typeof v) && !["immediateRender", "lazy", "overwrite", "id"].includes(k)));
const rootOf = (t) => { let r = t; while (r.parent && r.parent !== api().gsap.globalTimeline) r = r.parent; return r; };
function offset(t) { const r = rootOf(t); let s = 0; for (let n = t; n && n !== r; n = n.parent) s += n.startTime(); return t === r ? t.delay() : s + r.delay(); }

// A staggered tween is a small timeline inside. Its duration means one item, as in the code.
const itemDuration = (t) => (t.timeline ? t.timeline.getChildren()[0]?.duration() ?? t.duration() : t.duration());

function info(t) {
  let m = meta.get(t);
  if (!m) {
    const vars = clean(t.vars), ease = typeof t.vars.ease === "string" ? t.vars.ease : t.vars.ease ? "custom" : api().gsap.defaults().ease || "power1.out";
    m = { vars, original: { start: offset(t) * 1000, duration: itemDuration(t) * 1000, ease } };
    meta.set(t, m);
  }
  return m;
}

function tweens() {
  if (!api()) return [];
  const list = new Set();
  for (const t of api().seen) (t.getChildren ? t.getChildren(true, true, false) : [t]).forEach((x) => x.targets && list.add(x));
  const byId = new Map(); // React strict mode runs effects twice, so the last copy wins
  for (const t of list) {
    const el = t.targets().find((x) => x?.dataset?.tw && x.isConnected);
    if (!el) continue;
    const m = info(t), copies = same(el.dataset.tw);
    m.group = `gsap|${el.dataset.tw}|${JSON.stringify(m.vars)}`;
    byId.set(`${m.group}|${copies.indexOf(el)}`, { t, el, m });
  }
  return [...byId.values()];
}

const props = (vars) => Object.keys(vars).filter((k) => !["duration", "delay", "ease", "stagger", "repeat", "yoyo", "runBackwards", "startAt"].includes(k)).join(", ");

function assign(t, field, v, m) {
  if (field === "duration") {
    if (t.timeline) t.timeline.getChildren().forEach((c) => c.duration(v / 1000)), t.duration(t.timeline.totalDuration());
    else t.duration(v / 1000);
  }
  if (field === "start") {
    const r = rootOf(t);
    if (r === t) t.delay(Math.max(0, v / 1000));
    else { let s = r.delay(); for (let n = t.parent; n && n !== r; n = n.parent) s += n.startTime(); t.startTime(Math.max(0, v / 1000 - s)); }
  }
  if (field === "ease" && !(v === "custom")) {
    const p = parse(v), fn = v.startsWith("cubic") ? bezier(p.points) : api().gsap.parseEase(v);
    t.vars.ease = fn; t._ease = fn;
    if (t.timeline) t.timeline.getChildren().forEach((c) => { c.vars.ease = fn; c._ease = fn; });
  }
  (m.now ||= {})[field] = v;
}

export const gsapEngine = {
  id: "gsap",
  tracks(els) {
    const set = new Set(els), mine = tweens().filter((x) => set.has(x.el));
    const roots = new Set(mine.map((x) => rootOf(x.t)).filter((r) => r.getChildren)); // show the whole sequence, not one lonely bar
    const seen = new Set();
    return tweens().filter((x) => set.has(x.el) || roots.has(rootOf(x.t))).filter((x) => !seen.has(x.m.group) && seen.add(x.m.group)).map(({ t, el, m }) => ({
      engine: "gsap", id: m.group, el, tw: el.dataset.tw, t, type: rootOf(t).scrollTrigger ? "scroll" : "tween",
      name: t.vars.runBackwards ? "From" : t.vars.startAt ? "From, to" : "To", props: props(m.vars),
      start: m.now?.start ?? m.original.start, duration: m.now?.duration ?? m.original.duration, ease: m.now?.ease ?? m.original.ease,
      loop: t.repeat() === -1, tail: t.timeline ? Math.max(0, t.duration() - itemDuration(t)) * 1000 : 0, original: m.original, vars: m.vars,
    }));
  },
  set(track, field, value) {
    const d = describe(track.el), v = field === "ease" ? value : Math.round(value);
    state.put({ kind: "motion", engine: "gsap", key: `g|${track.id}|${field}`, group: track.id, ...d, prop: field, to: String(v), from: String(field === "ease" ? track.original.ease : Math.round(track.original[field])), vars: track.vars, scope: "all", index: 0, count: same(track.tw).length, screen: "both" });
  },
  /** Make every tween match the edits, including after undo. */
  sync() {
    const edits = state.all().filter((e) => e.engine === "gsap");
    for (const { t, m } of tweens()) for (const f of ["start", "duration", "ease"]) {
      const e = edits.find((x) => x.group === m.group && x.prop === f);
      const want = e ? (f === "ease" ? e.to : Number(e.to)) : m.original[f];
      if ((m.now?.[f] ?? m.original[f]) !== want) assign(t, f, want, m);
    }
  },
  prepare(tracks) {
    const groups = new Set(tracks.map((t) => t.id));
    const roots = new Set(tweens().filter((x) => groups.has(x.m.group)).map((x) => rootOf(x.t)).filter((r) => !r.scrollTrigger));
    roots.forEach((r) => r.pause());
    return {
      seek: (time) => roots.forEach((r) => r.pause(Math.max(0, time / 1000 - r.delay()))),
      release: () => roots.forEach((r) => (r.repeat() === -1 ? r.play() : r.progress(1))),
    };
  },
};
