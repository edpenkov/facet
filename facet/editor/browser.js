// The bars of a browser around a page, drawn in page pixels: what they take is not left for the site. Only a picture, nothing in it can be pressed.
import { h, icon } from "./ui.js";
import { pages, frame, SIZES, viewOf, barsOf, screenHeight } from "./frame.js";

const BACK = "M13 8H3.5M7.5 4l-4 4 4 4", NEXT = "M3 8h9.5M8.5 4l4 4-4 4", AGAIN = "M12.5 8A4.5 4.5 0 1 1 11 4.6M11.5 2v3h-3", STAR = "M8 2.8l1.6 3.3 3.6.5-2.6 2.5.6 3.6L8 11l-3.2 1.7.6-3.6L2.8 6.6l3.6-.5z", DOTS = "M8 3.5v1M8 7.5v1M8 11.5v1", MORE = "M3.5 8h1M7.5 8h1M11.5 8h1", CROSS = "M5 5l6 6M11 5l-6 6", PLUS = "M8 3.5v9M3.5 8h9", LOCK = "M3 5.5h5M11 5.5h2M3 10.5h2M8 10.5h5M9.5 4v3M6.5 9v3", GLOBE = "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM2.5 8h11M8 2.5c-3.5 3.5-3.5 7.5 0 11M8 2.5c3.5 3.5 3.5 7.5 0 11";
let parts = [];

export function mountBrowser() {
  parts = pages.map((p) => {
    const name = h("span"), sign = h("em"), address = h("span"), top = h("div", { class: `chrome ${p.mode}`, "aria-hidden": "true", hidden: true }), bottom = h("div", { class: "chrome mobile below", "aria-hidden": "true", hidden: true });
    if (p.mode === "desktop") top.append(
      h("div", { class: "strip" }, h("i", { class: "lights" }), h("div", { class: "tab" }, sign, name, icon(CROSS)), icon(PLUS)),
      h("div", { class: "tools" }, icon(BACK, 16), icon(NEXT, 16), icon(AGAIN, 16), h("div", { class: "address" }, icon(LOCK), address, icon(STAR)), h("i", { class: "me" }), icon(DOTS)));
    else {
      top.append(h("div", { class: "status" }, h("b", {}, "9:41"), h("svg", { viewBox: "0 0 66 12", width: 66, height: 12, fill: "currentColor" }, h("path", { d: "M0 8h3v4H0zM5 6h3v6H5zM10 3h3v9h-3zM15 0h3v12h-3zM31 12l-2.6-3a4 4 0 0 1 5.2 0zM26.7 7.2l-1.4-1.6a8.6 8.6 0 0 1 11.4 0l-1.4 1.6a6.6 6.6 0 0 0-8.6 0zM23.7 3.8 22.3 2.2a13 13 0 0 1 17.4 0l-1.4 1.6a11 11 0 0 0-14.6 0zM46 0h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H46a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2zM65 4h1v4h-1z" }))), h("div", { class: "tools" }, h("div", { class: "address" }, address)));
      bottom.append(h("div", { class: "keys" }, icon(BACK), icon(NEXT), h("i", { class: "add" }, icon(PLUS)), h("i", { class: "count-of" }, "1"), icon(MORE)), h("i", { class: "home" }));
    }
    p.el.after(top, bottom);
    return { p, top, bottom, name, sign, address, sig: "", said: "" };
  });
}

/** Runs with every frame, together with the names above the pages. */
export function drawBrowser() {
  for (const x of parts) {
    const { p, top, bottom } = x, on = viewOf(p.mode) === "browser", bars = barsOf(p.mode), w = SIZES[p.mode], s = frame.scale, sig = [on, p.x, p.top, s, w, bars.top].join();
    if (sig !== x.sig) {
      x.sig = sig;
      top.hidden = !on; bottom.hidden = !on || !bars.bottom;
      const put = (n, y, tall) => Object.assign(n.style, { left: `${p.x}px`, top: `${y}px`, width: `${w}px`, height: `${tall}px`, transform: `scale(${s})` });
      put(top, p.top, bars.top); put(bottom, p.top + (screenHeight(p.mode) - bars.bottom) * s, bars.bottom);
    }
    if (!on || !p.ready || !p.doc?.head) continue;
    const { host, pathname } = p.win.location, title = p.doc.title || host, mark = p.doc.querySelector('link[rel~="icon"]')?.href || "", said = [title, host, pathname, mark].join("|");
    if (said === x.said) continue;
    x.said = said;
    x.name.textContent = title; x.address.textContent = p.mode === "mobile" ? host : host + (pathname === "/" ? "" : pathname);
    x.sign.replaceChildren(mark ? h("img", { src: mark, alt: "", width: 16, height: 16 }) : icon(GLOBE));
  }
}
