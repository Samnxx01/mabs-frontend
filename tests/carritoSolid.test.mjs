import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compile = path => ts.transpileModule(fs.readFileSync(path, 'utf8'), {
  fileName: path,
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
}).outputText.replace(/^import[\s\S]*? from ['"][^'"]+['"];\r?\n/gm, '').replace(/export default /g, '').replace(/export /g, '');

const ctxCola = vm.createContext({});
vm.runInContext(compile('src/app/services/carrito/colaCarrito.ts') + '\nglobalThis.crear = crearColaCarrito;', ctxCola);

test('las operaciones esperan la hidratacion y siguen en orden despues de un fallo', async () => {
  let hidratar;
  const inicial = new Promise(resolve => { hidratar = resolve; });
  const ejecutar = ctxCola.crear(() => inicial), trace = [];
  const primero = ejecutar(async () => { trace.push('fallo'); throw Error('simulado'); });
  const segundo = ejecutar(async () => { trace.push('segundo'); return 'ok'; });
  const rechazo = assert.rejects(primero, /simulado/);
  await Promise.resolve(); assert.equal(trace.length, 0);
  hidratar(); await rechazo; assert.equal(await segundo, 'ok');
  assert.deepEqual(trace, ['fallo', 'segundo']);
});

test('dos altas consecutivas reutilizan el id confirmado sin esperar un render React', async () => {
  let state = { backendCartId: null, cartItems: [] };
  const calls = [];
  const ctx = vm.createContext({
    useCallback: fn => fn, useMemo: fn => fn(),
    carritoService: { agregarItem: async (id, productoId, quantity) => {
      calls.push({ id, productoId, quantity }); return { _id: 'cart', items: [{ id: productoId }] };
    } },
    saveProductColorsCache() {}, saveImageCache() {},
  });
  vm.runInContext(compile('src/app/hooks/carrito/useItemsCarrito.ts') + '\nglobalThis.hook = useItemsCarrito;', ctx);
  const hook = ctx.hook({ leerEstado: () => state, ejecutar: ctxCola.crear(async () => {}),
    applyBackendCart: cart => { state = { backendCartId: cart._id, cartItems: cart.items }; } });
  const product = { id: 'p', color: { pantone: 'ROJO' } };
  await Promise.all([hook.addToCart(product, 1), hook.addToCart(product, 2)]);
  assert.deepEqual(calls.map(call => call.id), ['', 'cart']);
});

test('agregar un tono aplica la respuesta completa sin una lectura HTTP adicional', async () => {
  const calls = [], actualizaciones = [];
  const ctx = vm.createContext({
    useCallback: fn => fn, useMemo: fn => fn(), isLegacyMultiColorLine: () => false,
    buscarLineaVariante: () => undefined,
    carritoService: {
      agregarItem: async () => { calls.push('add'); return { _id: 'cart', items: [{ id: 'p', quantity: 2 }] }; },
      obtenerOCrear: async () => { throw Error('lectura redundante'); },
    },
  });
  vm.runInContext(compile('src/app/hooks/carrito/useItemsCarrito.ts') + '\nglobalThis.hook = useItemsCarrito;', ctx);
  const hook = ctx.hook({ leerEstado: () => ({ backendCartId: 'cart', cartItems: [] }),
    ejecutar: ctxCola.crear(async () => {}), applyBackendCart: cart => actualizaciones.push(cart) });
  await hook.updateVariantQuantity({ id: 'p' }, { pantone: 'AZUL' }, 2);
  assert.deepEqual(calls, ['add']); assert.equal(actualizaciones[0].items[0].quantity, 2);
});

function estadoHook() {
  const states = [], refs = [], effects = [], pending = [], cambios = [];
  let cursor = 0, refIndex = 0, apply, realtime;
  const ctx = vm.createContext({
    useState(initial) { const i = cursor++; if (!(i in states)) states[i] = initial;
      return [states[i], value => { states[i] = value; cambios.push(i); }]; },
    useRef(initial) { return refs[refIndex++] ||= { current: initial }; },
    useEffect: fn => effects.push(fn), useMemo: fn => fn(), useCallback: fn => fn,
    crearColaCarrito: ctxCola.crear,
    useItemsCarrito: options => { apply = options.applyBackendCart; return {}; },
    useCarritoAjustado() {}, useCarritoRealtime: fn => { realtime = fn; },
    mapBackendCart: cart => cart.items, getCarritoPublicId: cart => cart._id || '',
    calcularResumenCarrito: () => ({}), clearCheckoutSessionCompleta() {}, toast: { info() {} },
    carritoService: {
      obtenerOCrear: () => new Promise(resolve => pending.push(resolve)),
      obtenerPorIdSeguro: async () => ({ _id: 'cart', estado: 'ACTIVO', items: [{ id: 'refrescado' }] }),
    },
  });
  vm.runInContext(compile('src/app/hooks/carrito/useEstadoCarrito.ts') + '\nglobalThis.hook = useEstadoCarrito;', ctx);
  return { effects, pending, cambios, apply: cart => apply(cart), realtime: () => realtime(),
    render() { cursor = refIndex = 0; return ctx.hook(); } };
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

test('la carga inicial obsoleta no sustituye una mutacion posterior y el socket usa lectura', async () => {
  const m = estadoHook(); m.render(); m.effects[0]();
  m.apply({ _id: 'cart', estado: 'ACTIVO', items: [{ id: 'nuevo' }] });
  m.pending[0]({ estado: 'CANCELADO', items: [] }); await flush();
  assert.equal(m.render().cartItems[0].id, 'nuevo');
  const recarga = m.realtime(); await flush();
  m.pending[1]({ _id: 'cart', estado: 'ACTIVO', items: [{ id: 'refrescado' }] });
  await recarga; assert.equal(m.render().cartItems[0].id, 'refrescado');
});

test('el desmontaje descarta el resultado y el cierre de carga pendientes', async () => {
  const m = estadoHook(); m.render(); const cleanup = m.effects[0](); cleanup();
  const before = m.cambios.length;
  m.pending[0]({ _id: 'cart', estado: 'ACTIVO', items: [] }); await flush();
  assert.equal(m.cambios.length, before);
});

test('la fila de producto conserva su identidad entre renders de la pagina', () => {
  const row = () => {};
  const ctx = vm.createContext({
    React: { createElement: (type, props, ...children) => ({ type, props, children }) },
    CartProductGroupRow: row,
    useCarritoPantalla: () => ({ cartItems: [{}], alertas: [], codigoInput: '', cartGroups: [{ productId: 'p', lines: [{}] }],
      detalleImpuestos: [], getAvailableColors() {} }),
    itemsConDescuento: () => [], hayLineaSinDisponibilidad: () => false, formatCOP: String,
  });
  for (const name of ['Button', 'Card', 'CardContent', 'Separator', 'Alert', 'AlertDescription', 'AlertTitle', 'Input',
    'DatosFacturacionInvitadoModal', 'Precarga', 'ArrowLeft', 'Info', 'Tag', 'X', 'AlertTriangle']) ctx[name] = () => {};
  vm.runInContext(compile('src/app/presentation/pages/carrito/Carrito.tsx') + '\nglobalThis.render = Carrito;', ctx);
  const filas = tree => !tree || typeof tree !== 'object' ? [] : Array.isArray(tree)
    ? tree.flatMap(filas) : [tree, ...filas(tree.children)].filter(node => node.type === row);
  assert.equal(filas(ctx.render())[0].type, row);
  assert.equal(filas(ctx.render())[0].type, row);
});
