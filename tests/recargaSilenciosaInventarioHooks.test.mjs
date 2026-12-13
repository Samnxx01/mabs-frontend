// Un aviso de catálogos, configuración o devoluciones recarga los datos sin activar `loading`: la precarga de la
// página desmontaba los modales abiertos con lo digitado. React real, sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, espia, montar } from './helpers/montarConReact.mjs';

const RUTA = 'src/app/hooks/inventario/pantalla/useCargaInventarioPantalla.ts';
const nada = () => {};

async function preparar(activeTab) {
  let avisar;
  const llamadas = [];
  const servicio = new Proxy({}, {
    get: (_, nombre) => (nombre === '__esModule' || nombre === 'then' ? undefined : () => {
      llamadas.push(nombre);
      return Promise.resolve([{ de: nombre }]);
    }),
  });
  const { useCargaInventarioPantalla } = cargar(RUTA, {
    'react-toastify': { toast: { error: nada } },
    '@/app/services/inventarioService': { default: servicio },
    '@/app/services/productosService': { default: servicio },
    '@/app/services/inventario/inventarioFormulariosService': { resolverMotivoPorTipo: () => '' },
    '@/app/services/inventario/inventarioTipoMovimientoKardex': {
      filtrarTiposMovimientoKardexEntrada: () => [], idTipoMovimiento: () => '', resolverTipoMovimientoKardexEntradaPorDefecto: () => null,
    },
    '@/app/hooks/inventario/useInventarioRealtime': { useInventarioRealtime: (manejador) => { avisar = manejador; } },
  });
  const set = { loading: espia(), proveedores: espia(), ordenes: espia(), comprobantes: espia() };
  const opciones = {
    activeTab, loading: false, setLoading: set.loading,
    existencias: { stockFiltro: { sku: '' }, setStockActual: nada, aplicarFiltroStock: nada },
    movimiento: { setMovimientoForm: nada, aplicarMotivosDesdeCausales: nada },
    comprobantes: { setComprobantesEntradaMov: set.comprobantes },
    compras: { setProveedoresCompra: set.proveedores, setOrdenesCompra: set.ordenes, refreshOrdenesCompra: nada },
    ajustes: { ajusteFiltro: {}, setAjustes: nada, cargarAjustes: () => Promise.resolve([]), refreshAjustes: nada },
    bodegas: { setBodegas: nada },
    configuracion: { setConfig: nada },
    catalogo: { repartirSkus: nada, skuForm: { unidadMedida: '' }, setSkuForm: nada },
    tiposMovimiento: { setTiposMovimiento: nada },
    unidades: { setUnidadesMedida: nada, setTiposUnidadMedida: nada },
    tiposProducto: { setTiposProducto: nada },
  };
  const h = await montar(() => useCargaInventarioPantalla(opciones), {});
  await h.asentar();
  const limpiar = () => { llamadas.length = 0; Object.values(set).forEach((s) => { s.llamadas.length = 0; }); };
  const emitir = async (scope) => { limpiar(); await h.actuar(() => avisar({ scopes: [scope] })); };
  return { h, set, llamadas, emitir, limpiar };
}

for (const scope of ['configuracion', 'catalogos', 'devoluciones']) {
  test(`un aviso de ${scope} recarga sin activar la precarga de la página`, async () => {
    const t = await preparar('stock');
    await t.emitir(scope);
    assert.ok(t.llamadas.includes('listarBodegas'));
    assert.deepEqual(t.set.loading.llamadas, []);
    assert.deepEqual(t.set.ordenes.llamadas, [], 'no vacía listas que no vuelve a pedir');
    assert.deepEqual(t.set.proveedores.llamadas, []);
    assert.deepEqual(t.set.comprobantes.llamadas, []);
    await t.h.desmontar();
  });
}

test('en movimientos, la recarga silenciosa pide proveedores, órdenes y comprobantes', async () => {
  const t = await preparar('movimientos');
  await t.emitir('catalogos');
  assert.deepEqual(t.set.proveedores.llamadas, [[[{ de: 'listarProveedoresCompra' }]]]);
  assert.deepEqual(t.set.ordenes.llamadas, [[[{ de: 'listarOrdenesCompraCompletas' }]]]);
  assert.deepEqual(t.set.comprobantes.llamadas, [[[{ de: 'listarComprobantesEntradaMovimientos' }]]]);
  await t.h.desmontar();
});

test('la recarga manual sigue mostrando la precarga y vaciando las listas de pestaña', async () => {
  const t = await preparar('stock');
  t.limpiar();
  await t.h.actuar(() => t.h.actual.loadData());
  assert.deepEqual(t.set.loading.llamadas, [[true], [false]]);
  assert.deepEqual(t.set.ordenes.llamadas, [[[]]]);
  await t.h.desmontar();
});
