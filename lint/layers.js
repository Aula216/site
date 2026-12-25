import { relative, resolve } from "node:path";

/** Each feature may import its own row and the ones above it. */
const layers = [
  ["auth", "donors", "team", "users"],
  ["calendar"],
  ["books"],
  ["groups"],
  ["loans"],
  ["recovery"],
  ["checks"],
  ["reports"],
  ["chat"],
  ["changes"],
  ["guide"],
  ["mcp"],
];

/** The MCP server answers anyone, so it reads only what is public. */
const only = { mcp: ["books", "calendar", "loans"] };

const src = resolve(import.meta.dirname, "../src");
const layerOf = (feature) => layers.findIndex((row) => row.includes(feature));

/** The path inside `src` of an import, or null for a package. */
function targetOf(source, file) {
  if (source.startsWith("@/")) return source.slice(2);
  if (source.startsWith(".")) return relative(src, resolve(file, "..", source));
  return null;
}

/** Why a file may not import a target, or null. Both are paths inside `src`. */
function refusal(file, target) {
  const [area, part] = file.split("/");
  const [targetArea, feature] = target.split("/");
  const isBase = area === "lib" || (area === "components" && ["ui", "catalogue"].includes(part));

  if (!isBase && area !== "features") return null;
  if (targetArea === "app") return `${area}/${part} may not import a page`;
  if (targetArea !== "features" || feature === part) return null;
  if (isBase) return `${area}/${part} may not import a feature`;
  if (layerOf(part) < 0) return `add ${part} to the layers in lint/layers.js`;

  const allowed = only[part]?.includes(feature) ?? layerOf(feature) <= layerOf(part);
  return allowed ? null : `${part} may not import ${feature}: see the order in lint/layers.js`;
}

const oneWay = {
  meta: {
    type: "problem",
    docs: { description: "Imports between features run one way." },
  },
  create(context) {
    const file = relative(src, context.filename);

    const check = (node) => {
      if (typeof node.source?.value !== "string") return;
      const target = targetOf(node.source.value, context.filename);
      const message = target && refusal(file, target);
      if (message) context.report({ node, message });
    };

    return {
      ImportDeclaration: check,
      ImportExpression: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};

const plugin = {
  meta: { name: "layers" },
  rules: { "one-way": oneWay },
};

export default plugin;
