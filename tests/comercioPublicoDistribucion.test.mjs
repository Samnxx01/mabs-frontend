// Compara los modelos extraídos con las acciones literales de los componentes anteriores.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const transpilar = (source) => ts.transpileModule(source.replace(/import\.meta\.env\.VITE_API_BASE_URL/g, "''"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;

function original(nombre) {
  const source = readFileSync(`tests/fixtures/${nombre}ComercioAnterior.txt`, 'utf8');
  const sf = ts.createSourceFile(`${nombre}.tsx`, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const fn = sf.statements.find((n) => ts.isFunctionDeclaration(n) && n.name?.text === nombre);
  const end = fn.body.statements.find((n) => ts.isReturnStatement(n) || ts.isIfStatement(n)).getFullStart();
  const body = source.slice(fn.body.getStart(sf) + 1, end);
  const ast = ts.createSourceFile('body.ts', body, ts.ScriptTarget.Latest, true);
  const names = [];
  for (const statement of ast.statements) if (ts.isVariableStatement(statement)) {
    for (const decl of statement.declarationList.declarations) {
      if (ts.isIdentifier(decl.name)) names.push(decl.name.text);
      else if (ts.isArrayBindingPattern(decl.name)) names.push(...decl.name.elements.map((e) => e.name.getText(ast)));
    }
  }
  let helpers = '';
  if (nombre === 'DetalleProducto') helpers = source.slice(source.indexOf('const PLACEHOLDER'), fn.getFullStart());
  if (nombre === 'CategoryCard') helpers = "const PLACEHOLDER = 'https://placehold.co/300x300/f3f4f6/a3a3a3?text=IMG';";
  return `${helpers}\nexport function model(${fn.parameters.map((p) => p.getText(sf)).join(', ')}) {${body}\nreturn {${names.join(',')}};}`;
}

function preparar(source, nombre) {
  const slots = [], traza = [], efectos = [];
  let cursor = 0;
  const react = {
    useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial; return [slots[i], (v) => { slots[i] = typeof v === 'function' ? v(slots[i]) : v; }]; },
    useRef(initial) { const i = cursor++; return slots[i] ||= { current: initial }; },
    useMemo(fn) { cursor++; return fn(); },
    useEffect(fn) { cursor++; efectos.push(fn); },
  };
  const globals = {
    ...react, useNavigate: () => (...args) => traza.push(['navigate', ...args]), useParams: () => ({ id: 'prod' }),
    useCart: () => ({ addToCart: async (...args) => traza.push(['cart', ...args]) }),
    useContenidoPublicoEnVivo: () => {}, useImagenCardGlobal: () => ({}), resolveImagenCard: (a) => a || {},
    useImagenCategoriasGlobal: () => ({ categoria: {}, subcategoria: {} }), resolveImagen: () => ({}),
    productosService: { obtenerProductoPublico: async () => ({ _id: 'prod', nombre: 'Crema', precio: 120, imagenes: ['/imagen.jpg'], productoVentaRelacion: { coloresPermitidos: [] } }) },
    mapProducto: (p) => ({ id: p._id, name: p.nombre, price: p.precio, image: '/imagen.jpg' }),
    getProductoDescripcionCompleta: () => 'Descripción',
    toast: { success: (...args) => traza.push(['success', ...args]), error: (...args) => traza.push(['error', ...args]) },
    setTimeout: (_fn, ms) => { traza.push(['timeout', ms]); },
    console: { log: (...args) => traza.push(['log', ...args]) },
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : ['2026-12-14T00:00:00Z'])); } },
  };
  const helpers = { exports: {} };
  vm.runInNewContext(transpilar(readFileSync('src/app/services/productoPublicoDetalle.ts', 'utf8')), helpers);
  const module = { exports: {}, ...globals, require(name) {
    if (name === 'react') return react;
    if (name === 'react-router-dom') return { useNavigate: globals.useNavigate, useParams: globals.useParams };
    if (name === 'react-toastify') return { toast: globals.toast };
    if (name.endsWith('CartProvider')) return { useCart: globals.useCart };
    if (name.endsWith('productosService')) return { default: globals.productosService, mapProducto: globals.mapProducto, getProductoDescripcionCompleta: globals.getProductoDescripcionCompleta };
    if (name.endsWith('productoPublicoDetalle')) return helpers.exports;
    if (name.includes('contenidoPublicoRealtime')) return { useContenidoPublicoEnVivo: globals.useContenidoPublicoEnVivo };
    return globals;
  } };
  vm.runInNewContext(transpilar(source), module);
  return { traza, efectos, render: (...args) => { cursor = 0; return module.exports[nombre](...args); } };
}

for (const [originalName, hook, path] of [
  ['ProductCard', 'useProductCard', 'src/app/hooks/productos/publico/useProductCard.ts'],
  ['CategoryCard', 'useCategoryCard', 'src/app/hooks/productos/publico/useCategoryCard.ts'],
  ['CartQuantityInput', 'useCartQuantityInput', 'src/app/hooks/carrito/useCartQuantityInput.ts'],
  ['DetalleProducto', 'useDetalleProducto', 'src/app/hooks/productos/publico/useDetalleProducto.ts'],
]) test(`${originalName}: extraer conserva navegación, cantidades y acciones`, async () => {
  const run = async (source, name) => {
    const h = preparar(source, name);
    const props = { product: { id: 'prod' }, category: { id: 'cat / uno', image: '/uno.jpg' }, value: 3, min: 1, max: 4, disabled: false,
      onChange: (value) => h.traza.push(['quantity', value]), onAddToCart: (p) => h.traza.push(['add', p.id]) };
    let result = h.render(props);
    if (originalName === 'ProductCard') {
      result.handleProductClick(); result.handleAddToCart({ stopPropagation: () => h.traza.push(['stop']) }); result.handleQuickView({ stopPropagation: () => h.traza.push(['stop']) });
    } else if (originalName === 'CategoryCard') result.handleCategoryClick();
    else if (originalName === 'CartQuantityInput') {
      result.setDraft('99'); result = h.render(props); result.commitDraft();
      result.setDraft('texto'); result = h.render(props); result.commitDraft();
    } else {
      for (const effect of h.efectos) effect();
      await new Promise((resolve) => setImmediate(resolve));
      result = h.render(); await result.handleAddToCart();
    }
    return JSON.parse(JSON.stringify(h.traza));
  };
  assert.deepEqual(await run(readFileSync(path, 'utf8'), hook), await run(original(originalName), 'model'));
});
