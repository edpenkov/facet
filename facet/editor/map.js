// The whole page in small, in the corner of the stage. The outline is the part on screen: drag it to scroll.
import { h, drag } from "./ui.js";
import { frame } from "./frame.js";
import { chosen } from "./target.js";

const MAX = { w: 76, h: 190 }, LIMIT = 5000;
let box, canvas, view, k = 1, timer, tall = 0, y = -1, awake;

export function mountMap(stage) {
  canvas = h("canvas"); view = h("i");
  box = h("div", { class: "map", hidden: true, title: "The whole page. Drag to scroll", onpointerdown: (e) => {
    const top = canvas.getBoundingClientRect().top, go = (at) => frame.win.scrollTo({ top: (at - top) / k - frame.win.innerHeight / 2, behavior: "instant" });
    go(e.clientY); box.classList.add("on");
    drag(e, (_, __, m) => go(m.clientY), () => box.classList.remove("on"));
  } }, canvas, view);
  stage.append(box);
  tall = 0; y = -1;
  loop();
}

function loop() {
  if (!box?.isConnected) return;
  requestAnimationFrame(loop);
  if (!frame.ready || !frame.doc?.body) return;
  const now = frame.doc.documentElement.scrollHeight;
  if (Math.abs(now - tall) > 2) { tall = now; drawMap(); }
  if (frame.win.scrollY === y) return;
  y = frame.win.scrollY;
  outline();
  // It is dim while nothing happens, so that it does not cover the site.
  box.classList.add("awake"); clearTimeout(awake); awake = setTimeout(() => box?.classList.remove("awake"), 900);
}
const outline = () => Object.assign(view.style, { top: `${y * k}px`, height: `${frame.win.innerHeight * k}px` });

export function drawMap() { clearTimeout(timer); timer = setTimeout(draw, 80); }

function draw() {
  const win = frame.win, doc = frame.doc;
  if (!box?.isConnected || !doc?.body) return;
  const w = win.innerWidth, all = doc.documentElement.scrollHeight;
  box.hidden = all <= win.innerHeight + 4;
  if (box.hidden) return;
  k = Math.min(MAX.w / w, MAX.h / all);
  const d = devicePixelRatio || 1, W = Math.round(w * k), H = Math.round(all * k), pen = canvas.getContext("2d");
  Object.assign(canvas, { width: W * d, height: H * d }); Object.assign(canvas.style, { width: `${W}px`, height: `${H}px` });
  pen.scale(d, d);
  const put = (el, color, min = 0.6) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; pen.fillStyle = color; pen.fillRect(r.left * k, (r.top + win.scrollY) * k, Math.max(min, r.width * k), Math.max(min, r.height * k)); };
  // Every element, also one that does not come from a component: a page can hold ready-made HTML.
  for (const el of [...doc.body.querySelectorAll("*")].slice(0, LIMIT)) {
    if (/^(IMG|VIDEO|CANVAS)$/.test(el.tagName)) put(el, "#6b6b6b");
    else if ([...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) put(el, "#a3a3a359");
    else if (/^(SECTION|HEADER|FOOTER|ARTICLE)$/.test(el.tagName)) put(el, "#ffffff0d");
  }
  for (const el of chosen()) put(el, "#1b8de5", 2);
  outline();
}
