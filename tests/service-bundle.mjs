import compiler from "typescript";
import fs from "node:fs";
import path from "node:path";

// Compile the application's JavaScript service modules for isolated fixture setup
// and direct permission checks inside the same browser origin as the UI.
function serviceBundle(names) {
  const root = path.resolve(import.meta.dirname, "..");
  const modules = {};
  function load(file) {
    const id = path.relative(root, file);
    if (modules[id]) return id;
    const js = compiler.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: compiler.ModuleKind.CommonJS, target: compiler.ScriptTarget.ES2022 },
    }).outputText;
    const dependencies = {};
    modules[id] = { js, dependencies };
    for (const [, name] of js.matchAll(/require\("([^"]+)"\)/g)) {
      const resolved = name.startsWith("@/") ? path.resolve(root, "src", name.slice(2)) : path.resolve(path.dirname(file), name);
      dependencies[name] = load(fs.existsSync(resolved) ? resolved : resolved + ".js");
    }
    return id;
  }
  const entries = Object.fromEntries(Object.entries(names).map(([key, name]) => [key, load(path.join(root, "src", "features", name + ".js"))]));
  return `(() => {
    const definitions = ${JSON.stringify(modules)};
    const entries = ${JSON.stringify(entries)};
    const cache = new Map();
    function load(id) {
      if (cache.has(id)) return cache.get(id).exports;
      const module = { exports: {} };
      cache.set(id, module);
      const { js, dependencies } = definitions[id];
      new Function("require", "module", "exports", js)((name) => load(dependencies[name]), module, module.exports);
      return module.exports;
    }
    return Object.fromEntries(Object.entries(entries).map(([key, id]) => [key, load(id)]));
  })()`;
}

export { serviceBundle };
