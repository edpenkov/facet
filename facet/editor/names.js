// What to call an element. The component name alone is useless when a whole page is one component.
const TAGS = { h1: "Heading 1", h2: "Heading 2", h3: "Heading 3", h4: "Heading 4", h5: "Heading 5", h6: "Heading 6", p: "Text", span: "Text", small: "Small text", strong: "Bold text", em: "Italic text", b: "Bold text", i: "Italic text", blockquote: "Quote", a: "Link", button: "Button", img: "Image", picture: "Picture", source: "Image source", video: "Video", svg: "Icon", path: "Icon shape", ul: "List", ol: "List", li: "List item", nav: "Navigation", section: "Section", article: "Article", main: "Main", header: "Header", footer: "Footer", aside: "Aside", form: "Form", input: "Input", textarea: "Text area", label: "Label", div: "Block" };
const words = (s) => { const t = s.replace(/[-_]+/g, " ").replace(/([a-z\d])([A-Z])/g, "$1 $2").trim().toLowerCase(); return t[0].toUpperCase() + t.slice(1); };

/** CSS module class to { file, name }: "Home-module__YeEf2G__heroTitle" (Turbopack) or "Home_heroTitle__YeEf2" (webpack). */
export function moduleClass(className) {
  for (const c of (className || "").split(/\s+/)) {
    const m = c.match(/^(.+?)-module__.+?__(.+)$/) || c.match(/^([A-Za-z]\w*?)_([A-Za-z][\w-]*)__[\w-]{5}$/);
    if (m) return { file: m[1], name: m[2] };
  }
  return null;
}

/** True for the one element a component renders at its top. */
function isRoot(el) {
  const c = el.dataset.twc;
  if (!c || /^(Page|\w*Layout)$/.test(c) || el.parentElement?.closest(`[data-twc="${CSS.escape(c)}"]`)) return false;
  return ![...(el.parentElement?.children || [])].some((s) => s !== el && s.dataset?.twc === c && s.dataset.tw !== el.dataset.tw);
}

/** { name, comp }: a component root keeps its component name, everything else is named by class, id or tag. */
export function nameOf(el) {
  const cls = moduleClass(el.getAttribute("class")), file = el.dataset.tw?.split(":")[0].split("/").pop().replace(/\.\w+$/, "");
  // A class from someone else's stylesheet says what a generic wrapper is used for here.
  if (isRoot(el) && (!cls || cls.file === file)) return { name: el.dataset.twc, comp: true };
  const tag = el.tagName.toLowerCase();
  return { name: cls ? words(cls.name) : el.id ? words(el.id) : TAGS[tag] || tag, comp: false };
}
