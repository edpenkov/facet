// Groups of components, as deep as the design system has them. Used by its page and by the list of components in the editor.

/** Groups by folder: "components/forms/inputs/Text.tsx" is in "Forms/Inputs". What all files have in common is left out. */
export function byFolder(files) {
  const dirs = files.map((f) => f.split("/").slice(0, -1));
  let same = 0;
  while (dirs.length && dirs.every((d) => d.length > same && d[same] === dirs[0][same])) same++;
  return dirs.map((d) => d.slice(same).map((n) => n.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase())).join("/"));
}

const leaves = (kids) => kids.flatMap((k) => (k.kids ? leaves(k.kids) : [k]));
/** list: { name, group } with group as a path, such as "Value/Type/Size". Returns components, with a short name, and groups: { name, path, n, kids }. A group with one thing in it is left out. */
export function nest(list) {
  const top = { kids: [] };
  for (const item of list) {
    let at = top, path = "";
    for (const name of (item.group || "").split("/").filter(Boolean)) {
      path += `/${name}`;
      let g = at.kids.find((k) => k.path === path);
      if (!g) at.kids.push(g = { name, path, kids: [] });
      at = g;
    }
    at.kids.push({ ...item, short: item.name });
  }
  const tidy = (kids) => kids.flatMap((k) => {
    if (!k.kids) return [k];
    const all = leaves(k.kids), start = `${k.name} `;
    if (all.length > 1 && all.every((x) => x.name.startsWith(start))) for (const x of all) x.short = x.name.slice(start.length); // inside "Value" the name "Value text" is just "text"
    const inner = tidy(k.kids);
    if (inner.length === 1 && !inner[0].kids) return inner;
    return [{ ...k, kids: inner.length === 1 ? inner[0].kids : inner, n: all.length }]; // a group with only one group in it takes its place
  });
  return tidy(top.kids);
}
