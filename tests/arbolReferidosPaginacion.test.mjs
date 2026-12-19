import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const compile = path => ts.transpileModule(fs.readFileSync(path, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export default /g, '').replace(/export /g, '');

test('el servicio envia pagina y limite tanto en admin como en el perfil', async () => {
  const calls = [];
  const ctx = vm.createContext({ URLSearchParams, apiFetch: async (url, options) => { calls.push([url, options]); return {}; } });
  vm.runInContext(compile('src/app/services/admin/arbolReferidosVouchersService.ts') + '\nglobalThis.load = getMembresiaSeguridadReferidosMiRed;', ctx);
  await ctx.load(false, 3, 20); await ctx.load(true, 2, 10);
  assert.equal(calls[0][0], '/api/membresia/seguridad/referidos/mi-red?pagina=3&limite=20');
  assert.equal(calls[1][0], '/api/membresia/seguridad/mi-membresia?incluirRed=true&pagina=2&limite=10');
});

test('las paginas de hijos y comisiones conservan los elementos y limitan su renderizado', () => {
  let selected = 1;
  const ctx = vm.createContext({ useState: () => [selected, value => { selected = value; }] });
  vm.runInContext(compile('src/app/hooks/referidos/usePaginaRed.ts') + '\nglobalThis.hook = usePaginaRed;', ctx);
  const items = Array.from({ length: 25 }, (_, i) => i);
  const first = ctx.hook(items);
  assert.equal(first.items.length, 10);
  first.cambiarPagina(3);
  assert.deepEqual([...ctx.hook(items).items], [20, 21, 22, 23, 24]);
  assert.equal(ctx.hook(items.slice(0, 5)).pagina, 1);
  assert.equal(items.length, 25);
});

test('cada rama comienza cerrada y se abre solo al pulsar su boton', () => {
  let open = false;
  const ctx = vm.createContext({
    React: { createElement: (type, props, ...children) => ({ type, props: props || {}, children }) },
    useState: initial => { assert.equal(initial, false); return [open, fn => { open = fn(open); }]; },
    usePaginaRed: items => ({ items, total: items.length, pagina: 1, paginas: 1, limite: 10, cambiarPagina() {} }),
    ChevronDown() {}, ChevronRight() {}, Users() {}, Badge() {}, PaginacionRed() {}, RenovacionesReferido() {}, dinero: String, fecha: String,
  });
  vm.runInContext(compile('src/app/presentation/components/referidos/NodoReferidoComisiones.tsx') + '\nglobalThis.Nodo = NodoReferidoComisiones;', ctx);
  const nodo = { usuario: { id: 'a' }, referidos: [], vouchersHistoricos: [], nivel: 1 };
  // La fila es un contenedor: el botón que despliega es su primer hijo y «Renovaciones» queda fuera de él.
  const boton = arbol => arbol.children[0].children[0];
  const first = ctx.Nodo({ nodo });
  assert.equal(boton(first).type, 'button');
  assert.equal(boton(first).props['aria-expanded'], false);
  boton(first).props.onClick();
  assert.equal(boton(ctx.Nodo({ nodo })).props['aria-expanded'], true);
});

test('una respuesta atrasada no sustituye la pagina actual y el socket conserva su pagina', async () => {
  const states = [], refs = [], requests = [];
  let cursor = 0, refCursor = 0, realtime;
  const ctx = vm.createContext({
    useState: initial => { const i = cursor++; if (!(i in states)) states[i] = initial;
      return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useRef: initial => { const i = refCursor++; return refs[i] ||= { current: initial }; },
    useCallback: fn => fn, useMemo: fn => fn(), useEffect() {}, usePerfilRealtime() {},
    useComisionesRealtime: fn => { realtime = fn; },
    // El aviso de pagos de membresía recarga igual que el de comisiones.
    usePagosMembresiaRealtime() {},
    getMembresiaSeguridadReferidosMiRed: (_, pagina, limite) => new Promise(resolve => requests.push({ pagina, limite, resolve })),
  });
  vm.runInContext(compile('src/app/hooks/membresia/useArbolReferidosVouchers.ts') + '\nglobalThis.hook = useArbolReferidosVouchers;', ctx);
  const render = () => { cursor = 0; refCursor = 0; return ctx.hook(); };
  const old = render().cargar();
  render().cambiarPagina(2); const current = render().cargar();
  requests[1].resolve({ data: { tag: 'segunda', resumen: { totalReferidos: 30 }, paginacion: { pagina: 2 } } }); await current;
  requests[0].resolve({ data: { tag: 'primera' } }); await old;
  assert.equal(render().data.tag, 'segunda');
  const update = realtime(); assert.equal(requests[2].pagina, 2);
  requests[2].resolve({ data: render().data }); await update;
  render().cambiarLimite(20); const changed = render().cargar();
  assert.equal(requests[3].pagina, 1); assert.equal(requests[3].limite, 20);
  requests[3].resolve({ data: null }); await changed;
});
