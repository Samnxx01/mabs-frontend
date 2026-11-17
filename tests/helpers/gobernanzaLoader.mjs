import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

/** Loads the real TS catalog and pure helpers without mounting the application. */
export function crearGobernanzaLoader(stubs = {}) {
  const cache = new Map();
  function load(file) {
    const absolute = resolve(file);
    if (cache.has(absolute)) return cache.get(absolute);
    const exports = {};
    cache.set(absolute, exports);
    const source = readFileSync(absolute, 'utf8');
    const compiled = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
    }).outputText;
    vm.runInNewContext(compiled, { exports, URLSearchParams, console, ...stubs.globals,
      require(name) {
        if (name in stubs) return stubs[name];
        if (!name.startsWith('.')) throw new Error(`Dependencia sin stub: ${name}`);
        const path = resolve(dirname(absolute), name);
        const target = [path, `${path}.ts`, `${path}.tsx`, `${path}.js`].find(existsSync);
        if (!target) throw new Error(`No existe ${path}`);
        return load(target);
      },
    }, { filename: absolute });
    return exports;
  }
  return (file) => load(`src/app/presentation/pages/admin/gobernanza/${file}.ts`);
}
