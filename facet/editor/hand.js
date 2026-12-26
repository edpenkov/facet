// Space held down is a hand that moves the page. Space pressed twice plays the motion.
import { h, drag } from "./ui.js";
import { frame, pages, pageNow, spot, place, SIZES } from "./frame.js";

const TWICE = 350; // ms between two presses that belong together
let stage, sheet, down = false, busy = false, moved = false, last = 0, twice = () => {};

/** The sheet lies over the page while Space is down, so that nothing on the page gets the clicks. */
export function mountHand(el, onTwice) {
  stage = el; twice = onTwice; down = busy = false; last = 0;
  sheet = h("div", { class: "hand", hidden: true, onpointerdown: (e) => {
    if (!frame.ready) return;
    // The page under the pointer decides how far it can scroll, the other one goes along.
    const x = e.clientX - stage.getBoundingClientRect().left, p = pages.find((o) => o.ready && x >= o.x && x <= o.x + SIZES[o.mode] * frame.scale) || pageNow();
    const s = spot(p), from = new Map(pages.map((o) => [o, o.ready ? o.win.scrollY : 0]));
    busy = moved = true; sheet.classList.add("on");
    drag(e, (dx, dy) => {
      const first = !frame.placed;
      place(stage, s.x + dx, s.y + dy, p, from);
      if (first) document.dispatchEvent(new Event("facet:sync"));
    }, () => { busy = false; sheet.classList.remove("on"); show(); });
  } });
  stage.append(sheet);
}
const show = () => { if (sheet) sheet.hidden = !down && !busy; };

export function press(e) {
  e.preventDefault();
  if (e.repeat || down) return;
  const now = performance.now();
  if (now - last < TWICE && !moved) { last = 0; twice(); } else last = now;
  down = true; moved = false; show();
}
export function release() { down = false; show(); }
export const isHand = () => down || busy;
