import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, basename } from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

/** Carpetas donde viven ahora las fuentes de Gobernanza (se separaron de presentation). */
const RAICES_GOBERNANZA = [
  'src/app/services/gobernanza/support',
  'src/app/config/gobernanza/support',
  'src/app/presentation/pages/admin/gobernanza',
];

/** Busca el archivo real de un módulo de Gobernanza por nombre en las carpetas conocidas. */
function localizarGobernanza(file) {
  for (const raiz of RAICES_GOBERNANZA) {
    const candidato = resolve(raiz, `${file}.ts`);
    if (existsSync(candidato)) return candidato;
  }
  throw new Error(`No existe el módulo de Gobernanza ${file}`);
}

/** Resuelve un alias `@/app/...` a un archivo bajo src si existe. */
function resolverAlias(name) {
  const base = resolve('src', name.slice(2));
  return [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, resolve(base, 'index.ts')].find(existsSync) || null;
}

/** Claves de stub equivalentes a un alias: el nombre completo, `./archivo` y `./subcarpeta/archivo` tras `support/`. */
function clavesDeStub(name) {
  const claves = [name];
  const sinExt = name.replace(/\.(ts|tsx|js)$/, '');
  claves.push(`./${basename(sinExt)}`);
  const tras = sinExt.split('/support/')[1];
  if (tras) claves.push(`./${tras}`);
  return claves;
}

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
        const clave = clavesDeStub(name).find((k) => k in stubs);
        if (clave !== undefined) return stubs[clave];
        if (name.startsWith('@/app/') && (/\/gobernanza\//.test(name) || name === '@/app/services/acceso/resultadoCorreo')) {
          const real = resolverAlias(name);
          if (real) return load(real);
        }
        if (!name.startsWith('.')) throw new Error(`Dependencia sin stub: ${name}`);
        const path = resolve(dirname(absolute), name);
        const target = [path, `${path}.ts`, `${path}.tsx`, `${path}.js`].find(existsSync);
        if (!target) throw new Error(`No existe ${path}`);
        return load(target);
      },
    }, { filename: absolute });
    return exports;
  }
  return (file) => load(localizarGobernanza(file));
}
