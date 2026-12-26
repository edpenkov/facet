// What stands around the pages: their names and sizes above with two buttons for how the page is shown, and a line where the first screen ends.
import { h, icon } from "./ui.js";
import { drawBrowser } from "./browser.js";
import { frame, pages, SIZES, TOP, screenHeight, pageHeight, viewOf, setWidth } from "./frame.js";
import { SCREENS } from "./screens.js";

const DEVICE = { desktop: ["Laptop", "M3.5 3.5h9v6.5h-9zM1.5 12.5h13"], mobile: ["Phone", "M5 2.5h6v11H5zM7.5 11.5h1"] }, WINDOW = "M2.5 3.5h11v9h-11zM2.5 6.5h11M4.5 5h1M6.5 5h1";
let parts = [], closing = null;
/** Leave the width field and keep what was typed. */
export const closeWidth = () => closing?.();

export function mountBoard(stage, { show, changed, shown }) {
  parts = pages.map((p) => {
    const line = h("div", { class: "fold-line", "aria-hidden": "true" }, h("b"));
    const width = h("button", { type: "button", class: "wide-as", onclick: () => edit(p.mode) });
    const tall = h("span");
    const label = h("div", { class: "size" }, h("button", { type: "button", title: `Go to the ${p.mode} page`, onclick: () => show(p.mode) }, p.mode), width, h("span", {}, "×"), tall);
    const button = (name, d, view, back) => h("button", { type: "button", class: "as", "aria-label": `${name}, ${p.mode}`, onclick: () => shown(p.mode, (view === "screen" ? viewOf(p.mode) : viewOf(p.mode) === "browser") ? back : view) }, icon(d));
    const device = button(DEVICE[p.mode][0], DEVICE[p.mode][1], "screen", ""), browser = button("Browser", WINDOW, "browser", "screen");
    label.append(h("span", { class: "ways" }, device, browser));
    stage.append(line, label);
    return { p, line, label, width, tall, device, browser, sig: "" };
  });
  function edit(mode) {
    closeWidth();
    const { width, label } = parts.find((x) => x.p.mode === mode);
    const input = h("input", { class: "widthfield", "aria-label": `Width of the ${mode} page`, inputmode: "numeric", spellcheck: "false", value: SIZES[mode] });
    const set = (w) => { if (w > 0 && Math.round(w) !== SIZES[mode]) { setWidth(mode, w); changed(); } };
    const list = h("div", { class: "widths", onpointerdown: (e) => e.preventDefault(), onmousedown: (e) => e.preventDefault() }, SCREENS[mode].map(([name, w, t]) => h("button", { type: "button", "aria-pressed": String(w === SIZES[mode]), onclick: () => { set(w); end(false); } }, h("span", {}, name), h("b", {}, `${w} × ${t}`))));
    const end = (keep) => { if (closing !== done) return; closing = null; if (keep) set(parseFloat(input.value)); input.remove(); list.remove(); width.hidden = false; };
    const done = closing = () => end(true);
    input.addEventListener("blur", done);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") done();
      if (e.key === "Escape") end(false);
      if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); set((parseFloat(input.value) || SIZES[mode]) + (e.shiftKey ? 10 : 1) * (e.key === "ArrowUp" ? 1 : -1)); input.value = SIZES[mode]; }
    });
    width.hidden = true; width.after(input); label.append(list);
    input.focus(); input.select();
  }
  const loop = () => {
    if (!parts[0]?.label.isConnected) return;
    requestAnimationFrame(loop);
    for (const x of parts) draw(x, stage);
    drawBrowser();
  };
  loop();
}

function draw(x, stage) {
  const { p, line, label } = x, W = stage.clientWidth, H = stage.clientHeight, w = SIZES[p.mode] * frame.scale, tall = screenHeight(p.mode), view = viewOf(p.mode);
  const end = Math.round(p.y + (tall - (p.ready ? p.win.scrollY : 0)) * frame.scale);
  const sig = [view, p.x, p.top, p.y, w, tall, end, W, H, p.mode === frame.mode].join();
  if (sig === x.sig) return;
  x.sig = sig;
  x.width.textContent = SIZES[p.mode]; x.width.title = "Click to change the width"; x.tall.textContent = tall;
  x.tall.title = view === "browser" ? `Height of this screen. The browser leaves ${pageHeight(p.mode)} for the page` : view ? "Height of this screen" : "Height of this screen. The line on the page shows where it ends";
  x.device.setAttribute("aria-pressed", String(!!view)); x.device.title = view ? "Show the page without an end" : `Cut the page to the screen, ${SIZES[p.mode]} × ${tall}, and scroll inside it`;
  x.browser.setAttribute("aria-pressed", String(view === "browser")); x.browser.title = view === "browser" ? "Hide the browser" : "Show the page inside a browser";
  label.classList.toggle("on", p.mode === frame.mode);
  // In the middle of what can be seen of the page, or at its edge when that is too narrow.
  const from = Math.max(0, p.x), to = Math.min(W, p.x + w), mine = label.offsetWidth;
  label.style.left = `${Math.round(to - from > mine ? (from + to - mine) / 2 : p.x < 0 ? to - mine : p.x)}px`;
  label.style.top = `${p.top - TOP + 5}px`;
  line.hidden = !!view || end <= p.y || end >= H;
  Object.assign(line.style, { left: `${p.x}px`, width: `${w}px`, top: `${end}px` });
  line.firstChild.textContent = tall;
}
