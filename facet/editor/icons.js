// What kind of element a layer is, as a small icon. Drawn for FACET on a 14 px grid with 1 px lines, so that they stay sharp.
import { h, icon } from "./ui.js";

const PATHS = {
  component: "M7 2.5 11.5 7 7 11.5 2.5 7z",
  image: "M1.5 2.5h11v9h-11zM1.5 9.5l3-3 3 3 2-2 3 3M9 5h1",
  video: "M1.5 2.5h11v9h-11zM5.5 5v4l3.5-2z",
  link: "M6 4.5H4a2.5 2.5 0 0 0 0 5h2M8 4.5h2a2.5 2.5 0 0 1 0 5H8M5 7h4",
  button: "M1.5 4.5h11v5h-11zM4.5 7h5",
  list: "M5 3.5h7M5 7h7M5 10.5h7M2 3.5h1M2 7h1M2 10.5h1",
  item: "M5 7h7M2 7h1",
  input: "M1.5 3.5h11v7h-11zM4 5.5v3",
  icon: "M7 2 8.2 5.8 12 7 8.2 8.2 7 12 5.8 8.2 2 7 5.8 5.8z",
  section: "M1.5 2.5h11v9h-11zM1.5 5.5h11",
  block: "M1.5 2.5h11v9h-11zM5.5 2.5v9",
};
/** Stacked sheets for the Layers tab, the same diamond as on a component for the other one. */
export const LAYERS = "M7 2 12.5 5 7 8 1.5 5zM1.5 8 7 11 12.5 8", COMPONENT = PATHS.component;
const KIND = { img: "image", picture: "image", source: "image", video: "video", a: "link", button: "button", ul: "list", ol: "list", li: "item", input: "input", textarea: "input", select: "input", svg: "icon", path: "icon", section: "section", header: "section", footer: "section", main: "section", nav: "section", article: "section", aside: "section" };

export function iconOf(el, comp) {
  const tag = el.tagName.toLowerCase();
  if (comp) return icon(PATHS.component, 14);
  if (/^h[1-6]$/.test(tag)) return h("i", { class: "letters" }, tag);
  if (KIND[tag]) return icon(PATHS[KIND[tag]], 14);
  return [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) ? h("i", { class: "letters" }, "Aa") : icon(PATHS.block, 14);
}
