// Dev-only loader. Stamps every JSX element with where it lives in the code:
//   data-tw="components/FeatureCard.tsx:12:4"  data-twc="FeatureCard"
// That is how a click in the browser turns into an exact line for Claude Code.
const path = require("node:path");
const { parse } = require("@babel/parser");
const MagicString = require("magic-string").default || require("magic-string");

// Capitalised components that pass unknown props down to a real DOM node.
const FORWARDS = new Set(["Link", "Image"]);

// A shared wrapper such as <Reveal className={s.card}> is one line of code but many different blocks.
// Adding the CSS module class it was given keeps them apart: data-tw="components/Reveal.tsx:26:4#Home-module__x__card"
function passedClass(opening) {
  const attr = opening.attributes.find((a) => a.type === "JSXAttribute" && a.name.name === "className");
  const find = (n, parent, key) => {
    if (!n || typeof n.type !== "string") return null;
    if (n.type === "MemberExpression" && !n.computed && n.object.name === "props" && n.property.name === "className") return n;
    if (n.type === "Identifier" && n.name === "className" && !(parent.type === "MemberExpression" && key === "property" && !parent.computed) && !(parent.type === "ObjectProperty" && key === "key" && !parent.shorthand)) return n;
    for (const k in n) {
      if (k === "loc" || k === "__name") continue;
      for (const c of [].concat(n[k])) { const hit = c && typeof c === "object" && find(c, n, k); if (hit) return hit; }
    }
    return null;
  };
  return attr?.value?.type === "JSXExpressionContainer" ? find(attr.value.expression, attr.value, "expression") : null;
}

function tag(source, file) {
  let ast;
  try {
    ast = parse(source, { sourceType: "module", plugins: ["jsx", "typescript"] });
  } catch {
    return null; // let Next report the syntax error itself
  }
  const out = new MagicString(source);
  let touched = false;

  const nameOf = (n, parent) => {
    if (n.type === "FunctionDeclaration" && n.id) return n.id.name;
    if ((n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression") && parent) {
      if (parent.type === "VariableDeclarator" && parent.id.type === "Identifier") return parent.id.name;
      if (parent.type === "CallExpression") return parent.__name || null; // memo(), forwardRef()
    }
    return null;
  };

  const visit = (n, parent, comp) => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "VariableDeclarator" && n.init?.type === "CallExpression" && n.id.type === "Identifier") {
      n.init.__name = n.id.name;
    }
    const own = nameOf(n, parent);
    if (own && /^[A-Z]/.test(own)) comp = own;

    if (n.type === "JSXOpeningElement") {
      const nm = n.name;
      const isDom = nm.type === "JSXIdentifier" && (/^[a-z]/.test(nm.name) || FORWARDS.has(nm.name));
      const isMotion = nm.type === "JSXMemberExpression" && nm.object.name === "motion";
      const skip = ["html", "head", "body", "script", "style", "meta", "link", "title"].includes(nm.name);
      if ((isDom || isMotion) && !skip) {
        const at = (n.typeParameters || n.typeArguments || nm).end;
        const { line, column } = n.loc.start;
        const cls = passedClass(n), id = `${file}:${line}:${column}`;
        const stamp = cls ? `{${JSON.stringify(id)} + (/^\\S*__\\S+/.exec(${source.slice(cls.start, cls.end)} || "")?.[0] ?? "").replace(/^(?=.)/, "#")}` : `"${id}"`;
        out.appendLeft(at, ` data-tw=${stamp}${comp ? ` data-twc="${comp}"` : ""}`);
        touched = true;
      }
    }
    for (const k in n) {
      if (k === "loc" || k === "__name") continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach((c) => visit(c, n, comp));
      else if (v && typeof v === "object") visit(v, n, comp);
    }
  };
  visit(ast.program, null, null);
  return touched ? { code: out.toString(), map: out.generateMap({ source: file, includeContent: true, hires: true }) } : null;
}

module.exports = function tweakLoader(source) {
  const root = this.getOptions?.().root || process.cwd();
  const file = path.relative(root, this.resourcePath).split(path.sep).join("/");
  if (file.startsWith("tweak/") || file.includes("node_modules")) return source;
  const res = tag(source, file);
  if (!res) return source;
  this.callback(null, res.code, res.map);
};
module.exports.tag = tag;
