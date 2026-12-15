// Ejecuta la vista original y la extraída con hooks/services reales. Solo sustituye bordes externos:
// React/JSX, router, carrito, realtime, componentes visuales y transporte HTTP; nunca usa una DB.
import { build } from 'esbuild';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { montar } from './montarComponente.mjs';
import { serializarArbol } from './montarConRed.mjs';

const entrada = path.resolve('src/app/presentation/pages/productos/Productos.tsx');
const outDir = mkdtempSync(path.join(tmpdir(), 'mabs-catalogo-publico-'));
const arnes = readFileSync('tests/helpers/montarComponente.mjs', 'utf8');
const bloque = (nombre) => arnes.match(new RegExp(`const ${nombre} = \`([\\s\\S]*?)\`;`))[1];
let contador = 0;
const resolver = (base) => ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((ext) => base + ext).find(existsSync);

/** Empaqueta un snapshot o la fuente actual manteniendo las resoluciones relativas de Productos.tsx. */
export async function cargarCatalogo(source) {
  const leidos = new Map([[entrada, source]]);
  function nombres(especificador) {
    const result = new Set();
    for (const [file, text] of leidos) {
      const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
      for (const statement of sf.statements) {
        if (!ts.isImportDeclaration(statement) || statement.moduleSpecifier.text !== especificador) continue;
        const bindings = statement.importClause?.namedBindings;
        if (bindings && ts.isNamedImports(bindings)) for (const element of bindings.elements) {
          if (!element.isTypeOnly) result.add((element.propertyName || element.name).text);
        }
      }
    }
    return [...result];
  }
  const result = await build({
    stdin: { contents: source, resolveDir: path.dirname(entrada), sourcefile: entrada, loader: 'tsx' },
    bundle: true, write: false, format: 'esm', platform: 'node', target: 'node22', jsx: 'automatic', logLevel: 'silent',
    define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'catalogo-bordes', setup(b) {
      b.onResolve({ filter: /.*/ }, (args) => {
        const p = args.path;
        if (p === 'react') return { path: p, namespace: 'react-sim' };
        if (p.startsWith('react/jsx')) return { path: p, namespace: 'jsx-sim' };
        if (p === 'react-toastify') return { path: p, namespace: 'toast-sim' };
        if (p === 'react-router-dom') return { path: p, namespace: 'router-sim' };
        if (/CartProvider$/.test(p)) return { path: p, namespace: 'cart-sim' };
        if (/contenidoPublicoRealtime$/.test(p)) return { path: p, namespace: 'realtime-sim' };
        if (/(^|\/)api$/.test(p)) return { path: p, namespace: 'api-sim' };
        const base = p.startsWith('@/') ? path.resolve('src', p.slice(2)) : p.startsWith('.') ? path.resolve(args.resolveDir, p) : null;
        const file = base && resolver(base);
        if (file?.endsWith('.ts')) return { path: file };
        return { path: p, namespace: 'visual-sim' };
      });
      b.onLoad({ filter: /\.(ts|tsx)$/, namespace: 'file' }, (args) => { leidos.set(args.path, readFileSync(args.path, 'utf8')); return null; });
      b.onLoad({ filter: /.*/, namespace: 'react-sim' }, () => ({ contents: bloque('MOCK_REACT'), loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'jsx-sim' }, () => ({ contents: bloque('MOCK_JSX'), loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'toast-sim' }, () => ({ contents: bloque('MOCK_TOAST'), loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'router-sim' }, () => ({ contents: `
        export const useNavigate = () => (...args) => globalThis.__comp.servicio.acciones.push(['navigate', ...args]);
        export const useSearchParams = () => [new URLSearchParams(globalThis.__comp.servicio.query), (params, options) => {
          const g = globalThis.__comp; g.servicio.query = params.toString();
          g.servicio.acciones.push(['query', params.toString(), options]); g.runtime.sucio = true;
        }];`, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'cart-sim' }, () => ({ contents: `
        export const useCart = () => ({ addToCart: async (...args) => {
          const s = globalThis.__comp.servicio; s.acciones.push(['cart', ...args]);
          if (s.cartError) throw new Error(s.cartError);
        } });`, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'realtime-sim' }, () => ({ contents: `
        export const useContenidoPublicoEnVivo = (recurso, action) => { globalThis.__comp.servicio.realtime = action; };`, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'api-sim' }, () => ({ contents: `
        const registrar = (metodo) => (...args) => {
          const g = globalThis.__comp; g.llamadas.push({ metodo, args });
          return Promise.resolve().then(() => g.servicio.red(...args));
        };
        export const apiFetch = registrar('apiFetch'); export const apiFetchPublic = registrar('apiFetchPublic');`, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'visual-sim' }, (args) => ({ contents: `
        export default ${JSON.stringify(path.basename(args.path))};
        ${nombres(args.path).map((n) => `export const ${n} = ${JSON.stringify(n)};`).join('\n')}`, loader: 'js' }));
    } }],
  });
  const file = path.join(outDir, `catalogo-${contador++}.mjs`);
  writeFileSync(file, result.outputFiles[0].text);
  return (await import(pathToFileURL(file).href)).default;
}

/** Monta cada versión en un borde nuevo; normaliza únicamente fechas generadas al agregar al carrito. */
export function montarCatalogo(Componente, { red, query = '', cartError } = {}) {
  const acciones = [];
  globalThis.window = { scrollTo: (options) => acciones.push(['scroll', options]) };
  const modelo = montar(Componente, {}, { red, query, cartError, acciones });
  const texto = (n) => n == null || typeof n === 'boolean' ? '' : Array.isArray(n) ? n.map(texto).join('') : typeof n === 'object' ? texto(n.props?.children) : String(n);
  const cards = () => modelo.buscar((n) => n.type === 'ProductCard');
  return {
    ...modelo, cards, acciones,
    pagina: (n) => modelo.buscar((node) => node.type === 'Button' && texto(node).trim() === String(n))[0]?.props,
    snapshot: () => {
      const limpiar = (value) => JSON.parse(JSON.stringify(value, (key, item) => ['createdAt', 'updatedAt'].includes(key) ? '[fecha]' : item));
      return limpiar({ arbol: serializarArbol(modelo.buscar(() => true)[0]), llamadas: modelo.llamadas, acciones, toasts: modelo.toasts });
    },
  };
}
