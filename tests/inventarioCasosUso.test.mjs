import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

// Ejecuta la composición y los cuatro casos de uso reales. Solo reemplaza React,
// suscripciones y adaptadores de red; validaciones y transformaciones son reales.
function montar() {
  const slots = [], pendientes = [], llamadas = [], avisos = [];
  let indice = 0, dirty = true, result;
  const iguales = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const react = {
    useState: (initial) => {
      const i = indice++;
      if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial;
      return [slots[i], (value) => { const next = typeof value === 'function' ? value(slots[i]) : value; if (!Object.is(next, slots[i])) { slots[i] = next; dirty = true; } }];
    },
    useMemo: (fn, deps) => { const i = indice++; if (!iguales(slots[i]?.deps, deps)) slots[i] = { deps, value: fn() }; return slots[i].value; },
    useCallback: (fn, deps) => react.useMemo(() => fn, deps),
    useRef: (initial) => react.useMemo(() => ({ current: initial }), []),
    useEffect: (fn, deps) => { const i = indice++; if (!iguales(slots[i]?.deps, deps)) { slots[i] = { deps }; pendientes.push(fn); } },
  };
  const filas = [{ iud: 'sku-activo', sku: 'SKU1', nombre: 'Producto', precio: 10, estadoCatalogo: 'ACTIVO', estadoProducto: true }];
  const servicio = new Proxy({}, { get: (_, method) => async (...args) => {
    llamadas.push([method, ...args]);
    if (method === 'obtenerConfig') return {};
    if (method === 'listarProductosAdmin') return filas;
    if (method === 'listarCodigosBarrasRegistrados') return new Set();
    if (method === 'crearProductoAdmin') return { ...args[0], iud: 'sku-nuevo' };
    if (method === 'listarUnidadesMedidaAdmin') return [{ _id: 'unidad', codigo: 'UNIDAD', estado: true }];
    if (method === 'listarTiposMovimientoAdmin') return [{ _id: 'entrada', codigo: 'ENTRADA_COMPRA', estado: true, naturaleza: 'ENTRADA' }];
    if (method === 'crearBodega') return { ...args[0], _id: 'bodega-nueva', estado: true };
    return [];
  } });
  const ajustes = { cargar: async () => [], pagina: 1, tamano: 20, total: 0, pendientes: 0, cargando: false };
  const boundaries = {
    '@/app/providers/AuthProvider': { useAuth: () => ({ user: { tenantSuperAdminId: 'scope' } }) },
    '@/app/realtime/useRealtimeConnectionStatus': { useRealtimeConnectionStatus: () => false },
    '@/app/hooks/inventario/useInventarioTarjetasDinamicas': { useInventarioTarjetasDinamicas: () => ({ menuTabs: [{ value: 'stock' }], loading: false }) },
    '@/app/hooks/inventario/useInventarioRealtime': { useInventarioRealtime: () => {} },
    '@/app/hooks/useBarcodeScanner': { useBarcodeScanner: () => {} },
    '@/app/hooks/useListadoPaginado': { useListadoPaginado: () => ({}) },
    '@/app/hooks/inventario/useAjustesPaginados': { useAjustesPaginados: () => ajustes },
    '@/app/services/inventarioService': { __esModule: true, default: servicio, getAjusteInventarioId: (row) => row.iud || row._id },
    '@/app/services/productosService': { __esModule: true, default: servicio },
    '@/app/services/admin/inventarioService': { getSeguridadListarPaisesDepartamentosCiudades: async () => ({ departamentos: [] }) },
    react,
    'react-toastify': { toast: new Proxy({}, { get: (_, tipo) => (...args) => { avisos.push([tipo, ...args]); return 1; } }) },
  };
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} }; cache.set(file, module);
    const code = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
    const require = (specifier) => {
      if (boundaries[specifier]) return boundaries[specifier];
      const base = specifier.startsWith('@/') ? path.resolve('src', specifier.slice(2)) : path.resolve(path.dirname(file), specifier);
      const resolved = [base, base + '.ts', base + '.tsx'].find(existsSync);
      if (!resolved) throw new Error(`Import no simulado: ${specifier}`);
      const alias = '@/'+path.relative(path.resolve('src'), resolved).replaceAll('\\', '/').replace(/\.(ts|tsx)$/, '');
      if (boundaries[alias]) return boundaries[alias];
      return load(resolved);
    };
    vm.runInNewContext(code, { require, module, exports: module.exports, console, setTimeout, clearTimeout, Error, window: { confirm: () => true } }, { filename: file });
    return module.exports;
  }
  const hook = load(path.resolve('src/app/hooks/useInventario.ts')).useInventario;
  const render = () => { indice = 0; dirty = false; result = hook(); while (pendientes.length) pendientes.shift()(); return result; };
  return {
    llamadas, avisos, get value() { return result; }, render,
    async asentar() { for (let i = 0; i < 12; i++) { await new Promise((r) => setTimeout(r, 0)); if (dirty || !result) render(); } },
  };
}

test('la composición carga catálogos y conserva acciones de los cuatro casos de uso', async () => {
  const m = montar(); m.render(); await m.asentar();
  assert.equal(m.value.loading, false);
  assert.equal(m.value.productosSku[0].sku, 'SKU1');
  for (const accion of ['crearSku', 'guardarUnidadMedida', 'guardarBodegaForm', 'registrarMovimiento', 'solicitarAjuste']) assert.equal(typeof m.value[accion], 'function');
  assert.equal(m.llamadas.filter(([name]) => name === 'obtenerConfig').length, 1);
});

test('crear SKU conserva validación, selección del movimiento y reinicio del formulario', async () => {
  const m = montar(); m.render(); await m.asentar();
  await m.value.crearSku();
  assert.equal(m.llamadas.some(([name]) => name === 'crearProductoAdmin'), false);
  m.value.setSkuForm((prev) => ({ ...prev, sku: ' nuevo ', nombre: ' Nuevo ', precio: '12' })); await m.asentar();
  await m.value.crearSku(); await m.asentar();
  const [, payload] = m.llamadas.find(([name]) => name === 'crearProductoAdmin');
  assert.equal(payload.sku, 'NUEVO'); assert.equal(payload.nombre, 'Nuevo'); assert.equal(payload.precio, 12);
  assert.equal(m.value.movimientoForm.sku, 'NUEVO'); assert.equal(m.value.skuForm.sku, ''); assert.equal(m.value.saving, false);
});

test('el formulario de bodega valida y crea sin perder la lista del contenedor', async () => {
  const m = montar(); m.render(); await m.asentar();
  await m.value.guardarBodegaForm();
  assert.equal(m.llamadas.some(([name]) => name === 'crearBodega'), false);
  m.value.setBodegaForm((prev) => ({ ...prev, nombre: 'Principal', depId: 'dep', ciudadId: 'ciudad' })); await m.asentar();
  await m.value.guardarBodegaForm(); await m.asentar();
  assert.equal(m.value.bodegas[0].nombre, 'Principal'); assert.equal(m.value.bodegaForm.nombre, '');
});

test('confirmaciones repetidas antes del render no duplican la escritura y otras siguen permitidas', async () => {
  const m = montar(); m.render(); await m.asentar();
  await Promise.all([
    m.value.confirmarComprobanteMovimiento('recepcion-a'),
    m.value.confirmarComprobanteMovimiento('recepcion-a'),
    m.value.confirmarComprobanteMovimiento('recepcion-b'),
  ]);
  const confirmar = () => m.llamadas.filter(([name]) => name === 'confirmarRecepcionOrdenCompra');
  assert.equal(confirmar().length, 2);
  await m.value.confirmarComprobanteMovimiento('recepcion-a');
  assert.equal(confirmar().length, 3);
});
