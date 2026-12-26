// Runs the real editor on the sample and hands its parts to the design system page. Nothing here is drawn by hand, so the page always shows the editor as it is.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (ok, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(30)) if (ok()) return true; return false; };

// Its edits, its settings and its messages must not mix with those of the editor around it, which lives in the same tab.
for (const name of ["sessionStorage", "localStorage"]) {
  const kept = new Map();
  Object.defineProperty(window, name, { value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) } });
}
sessionStorage.setItem("facet:open", "1"); localStorage.setItem("facet:every", "1"); localStorage.setItem("facet:components", "1"); localStorage.setItem("facet:sound", "off");
let agent = false, batch = { status: "pending" };
const step = (id, parent, name, has, minutes, prop, from, to) => ({ id, parent, name, has, time: Date.now() - minutes * 6e4, page: "/", files: ["components/Card.tsx"], edits: [{ name: "Card", screen: "both", changes: [[prop, from, to]] }] });
const past = { at: "c", nodes: [step("a", null, "Softer corners", true, 50, "border radius", "8px", "20px"), step("b", "a", "Larger title", false, 30, "font size", "24px", "32px"), step("c", "a", "Smaller title", true, 5, "font size", "24px", "20px")], trial: { kind: "join", id: "b", asks: [{ key: "1", file: "components/Card.tsx", line: 7, pick: "now", now: "text-xl", step: "text-3xl" }] } };
window.fetch = async (url, o) => ({ ok: true, json: async () => (/history/.test(url) ? past : o ? { id: "sample" } : { agent, batch: { id: "sample", ...batch } }) });
// Asking for news every second would only make the page slower to open.
const every = window.setInterval;
window.setInterval = (fn, ms) => every(fn, Math.min(ms, 60));
// The browser draws a hidden frame only now and then, and the editor moves with every frame.
window.requestAnimationFrame = (fn) => setTimeout(() => fn(performance.now()), 16);
window.cancelAnimationFrame = clearTimeout;

async function run(take) {
  const at = (name) => import(`/ui/facet/editor/${name}.js`);
  const [main, state, target, { frame, pages }, zoom, timeline, applying, sound] = await Promise.all(["main", "state", "target", "frame", "zoom", "timeline", "apply", "sound"].map(at));
  sound.setOn(false);
  main.start();
  const root = document.getElementById("facet-root").shadowRoot, $ = (q) => root.querySelector(q);
  await until(() => pages.every((p) => p.settled));
  await document.fonts.ready;
  const el = (q) => frame.doc.querySelector(q), pick = async (q) => { target.selectEl(el(q)); await wait(120); };
  const framed = (name) => until(() => $(".ov.main > span")?.textContent === name, 2000);
  const pop = async (name, open) => { open(); if (await until(() => $(".pop"), 1000)) { await wait(80); take(name, $(".pop")); } root.dispatchEvent(new Event("pointerdown")); await wait(40); $(".pop")?.remove(); };

  take("top", $(".top"));
  take("nothing", $(".right"));

  await pick(".card");
  for (const s of root.querySelectorAll(".right > .sec")) take(s.matches(".now") ? "now" : s.querySelector(".sechead span").textContent, s);
  take("layers", $(".left")); take("components", $(".kit"));
  $(".nowlayer").dispatchEvent(new PointerEvent("pointerenter")); await wait(160); take("path", $(".path")); $(".path").hidden = true;
  await pop("colour", () => $(".right .tint .swatch").click());

  await pick(".card h2");
  await pop("font", () => $(".right .picker").click());
  await pop("weight", () => $(".right .picker.weight").click());

  // The canvas: an element with spacing, one that can be resized, and the tools of the zoom.
  await pick(".card"); await framed("Card");
  $(".ov.space.pad.ns")?.classList.add("on"); await wait(60); take("frames", $(".stage")); $(".ov.space.pad.ns")?.classList.remove("on");
  await pick(".badge"); await framed("Italic text");
  zoom.zoomOut(300, 300); await wait(600); take("zoomed", $(".stage"));
  zoom.usual();

  await pick(".card");
  take("bar", $(".bottom"));
  timeline.setUnfolded(true); await wait(320); take("timeline", $(".bottom")); timeline.setUnfolded(false, true);

  // Changes, and everything Claude Code may say about them.
  target.setStyle({ "border-radius": "20px" }); await wait(20);
  target.setStyle({ "padding-top": "36px", "padding-bottom": "36px" });
  target.setScope("one"); target.setStyle({ "background-color": "var(--color-sun)" }); target.setScope("all");
  await wait(80); take("top changed", $(".count")); take("Position changed", [...root.querySelectorAll(".right > .sec")].find((s) => s.querySelector(".sechead span")?.textContent === "Position"));
  $(".count").click(); await wait(120); take("changes", $(".editlist")); take("apply", $(".send"));
  await applying.apply(); await until(() => $(".card.alert"), 3000); await wait(60); take("waiting", $(".send")); take("top waiting", $(".count"));
  agent = true; batch = { status: "question", question: { text: "On mobile this padding would look too tight. Use 24px there?", options: ["Yes, 24px", "Keep it"] } };
  await until(() => $(".card .search"), 3000); take("question", $(".send"));
  batch = { status: "working" }; await until(() => /writing/.test($(".card").textContent), 3000); take("working", $(".send"));
  $("[aria-label=History]").click(); await until(() => $(".stephead"), 3000); root.querySelectorAll(".stephead")[1]?.click(); await wait(60); take("history", $(".editlist"));
}

try { await run(parent.take); } catch (e) { console.error("The editor could not be shown whole:", e); } finally { parent.finished(); }
