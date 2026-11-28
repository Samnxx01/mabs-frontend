// Contrato de services/productosService con /api/productos. La red va SIMULADA (tests/helpers/bundleServicio.mjs):
// por cada llamada se comprueba URL, método, body, mapeo del éxito y que cada status documentado se propaga tal cual
// (el service no traduce errores). Datos ficticios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const s = (await cargarServicio('src/app/services/productosService.ts')).default;
const P = '/api/productos';
const ID = '64b0000000000000000000a1';
const fallo = (status) => Object.assign(new Error(`[${status}] mensaje del servidor`), { status });
const dato = (data) => ({ ok: true, data });
const archivo = () => new File(['x'], 'a.png', { type: 'image/png' });
const L = [401, 403, 500];
const E = [400, 401, 403, 404, 409, 423, 500, 503];

// [funcion, args, metodo, url, statuses, respuesta, comprobar(resultado, opciones)]
const CASOS = [
  ['listarCategorias', [], 'GET', `${P}/categorias`, [500], dato([{ _id: ID, nombre: 'ROPA' }]), (r) => assert.equal(r[0].nombre, 'ROPA')],
  ['subirMediaCategoria', [ID, archivo(), 4], 'POST', `${P}/categorias/${ID}/media`, [400, 401, 404, 413, 500], dato({ url: '/x' }), (r) => assert.equal(r.url, '/x')],
  ['listarTiposProducto', [], 'GET', `${P}/tipos`, L, dato([1]), (r) => assert.deepEqual(r, [1])],
  ['crearCategoria', [{ nombre: 'a' }], 'POST', `${P}/categorias`, E, dato({ nombre: 'A' }), (r) => assert.equal(r.nombre, 'A')],
  ['actualizarCategoria', [ID, { estado: false }], 'PUT', `${P}/categorias/${ID}`, E, dato({ nombre: 'A' }), (r, o) => assert.deepEqual(o.body, { estado: false })],
  ['eliminarCategoria', [ID], 'DELETE', `${P}/categorias/${ID}`, E, { ok: true, msg: 'eliminada' }, (r) => assert.equal(r.msg, 'eliminada')],
  ['crearTipoProducto', [{ nombre: 'b' }], 'POST', `${P}/tipos`, E, dato({ codigo: 'B' }), (r) => assert.equal(r.codigo, 'B')],
  ['actualizarTipoProducto', [ID, { nombre: 'b' }], 'PUT', `${P}/tipos/${ID}`, E, dato({ codigo: 'B' }), (r) => assert.equal(r.codigo, 'B')],
  ['eliminarTipoProducto', [ID], 'DELETE', `${P}/tipos/${ID}`, E, { ok: true }, (r) => assert.equal(r, undefined)],
  ['listarProductos', [{ tipo: 'FISICO', destacado: true }], 'GET', `${P}/listar?tipo=FISICO&destacado=true`, [500], dato([1]), (r) => assert.equal(r.length, 1)],
  ['listarProductosAdmin', [{ resumenInventario: true }], 'GET', `${P}/listar?resumenInventario=true`, L, dato([1]), (r) => assert.equal(r.length, 1)],
  ['listarCatalogoPublico', [{ categoria: ID }], 'GET', `${P}/catalogo?categoria=${ID}`, [400, 500], dato([]), (r) => assert.deepEqual(r, [])],
  ['listarProductosVentasAdmin', [], 'GET', `${P}/admin/ventas/listar`, L, dato([1]), (r) => assert.equal(r.length, 1)],
  ['obtenerProductoPublico', [ID], 'GET', `${P}/detalle/${ID}`, [400, 404, 500], dato({ sku: 'S' }), (r) => assert.equal(r.sku, 'S')],
  ['obtenerProductoAdmin', [ID], 'GET', `${P}/admin/${ID}`, [400, 401, 404, 500], dato({ sku: 'S' }), (r) => assert.equal(r.sku, 'S')],
  ['buscarProductoPorCodigoBarras', ['A B'], 'GET', `${P}/admin/buscar-por-codigo?codigoBarras=A%20B`, [400, 401, 404, 500], dato({ stockDisponible: { total: 1 } }), (r) => assert.equal(r.stockDisponible.total, 1)],
  ['crearProductoAdmin', [{ nombre: 'n' }], 'POST', `${P}/admin/crear`, E, dato({ sku: 'S' }), (r, o) => assert.equal(o.body.nombre, 'n')],
  ['actualizarProductoAdmin', [ID, { destacado: true }], 'PUT', `${P}/admin/${ID}`, E, dato({ sku: 'S' }), (r, o) => assert.deepEqual(o.body, { destacado: true })],
  ['actualizarAfectaInventarioMasivo', [[ID], false], 'PUT', `${P}/admin/afecta-inventario/masivo`, E, dato({ actualizados: 1 }), (r, o) => assert.deepEqual(o.body, { ids: [ID], afectaInventario: false })],
  ['actualizarTipoMasivo', [[ID], 'X'], 'PUT', `${P}/admin/tipo/masivo`, E, dato({ actualizados: 1 }), (r, o) => assert.deepEqual(o.body, { ids: [ID], tipo: 'X' })],
  ['obtenerHistorialPrecioProducto', [ID], 'GET', `${P}/admin/${ID}/historial-precio?limit=50`, [400, 401, 404, 500], { ok: true, total: 1, data: [{}] }, (r) => assert.equal(r.total, 1)],
  ['obtenerLimitesCatalogo', [], 'GET', `${P}/admin/catalogo-config/limites`, L, dato({ nombreMax: 1 }), (r) => assert.equal(r.nombreMax, 1)],
  ['actualizarLimitesCatalogo', [{ nombreMax: 20 }], 'PUT', `${P}/admin/catalogo-config/limites`, E, dato({ nombreMax: 20 }), (r) => assert.equal(r.nombreMax, 20)],
  ['obtenerImagenCategoriasPublico', [], 'GET', `${P}/catalogo-config/imagen-categorias`, [500], dato({ categoria: {} }), (r, o) => assert.equal(o.useAuth, false)],
  ['actualizarImagenCategoria', [{ entidad: 'categoria', scope: 'todos', imagen: null }], 'PUT', `${P}/admin/catalogo-config/imagen-categorias`, E, dato(null), (r) => assert.equal(r, null)],
  ['obtenerImagenCardPublico', [], 'GET', `${P}/catalogo-config/imagen-card`, [500], dato({ ajuste: 'cover' }), (r) => assert.equal(r.ajuste, 'cover')],
  ['actualizarImagenCard', [{ scope: 'todos', imagenCard: null }], 'PUT', `${P}/admin/catalogo-config/imagen-card`, E, dato(null), (r) => assert.equal(r, null)],
  ['obtenerMiniCartConfigPublico', [], 'GET', `${P}/catalogo-config/mini-carrito`, [500], dato({ sidePanelThreshold: 2 }), (r) => assert.equal(r.sidePanelThreshold, 2)],
  ['subirMediaProductoVenta', [ID, archivo(), { principal: false }], 'POST', `${P}/admin/ventas/${ID}/media`, [400, 401, 404, 409, 413, 500, 503], dato({ tipo: 'image' }), (r) => assert.equal(r.tipo, 'image')],
  ['eliminarMediaProductoVenta', [ID], 'DELETE', `${P}/admin/ventas/media/${ID}`, [400, 401, 500, 503], { ok: true }, (r) => assert.equal(r, undefined)],
  ['desactivarProductoAdmin', [ID], 'DELETE', `${P}/admin/desactivar/${ID}`, E, { ok: true }, (r) => assert.equal(r, undefined)],
  ['eliminarProductoAdmin', [ID], 'DELETE', `${P}/admin/eliminar/${ID}`, E, { ok: true, eliminadoFisicamente: false, msg: 'm' }, (r) => assert.deepEqual(r, { eliminadoFisicamente: false, msg: 'm' })],
  ['importarProductosExcel', [archivo()], 'POST', `${P}/admin/importar/excel`, [400, 401, 409, 413, 500, 503], { ok: true, insertados: 1 }, (r) => assert.equal(r.insertados, 1)],
  ['listarCodigosBarrasRegistrados', [], 'GET', `${P}/admin/codigos-barras/registrados`, L, dato([ID]), (r) => assert.ok(r.has(ID))],
  ['eliminarCodigoBarrasAdmin', [ID], 'DELETE', `${P}/admin/${ID}/codigo-barras`, E, { ok: true }, (r) => assert.equal(r, undefined)],
];

for (const [funcion, args, metodo, url, statuses, respuesta, comprobar] of CASOS) {
  test(`productosService.${funcion}: ${metodo} ${url}`, async () => {
    prepararRed(respuesta);
    const r = await s[funcion](...args);
    const [c] = llamadasSerializadas();
    assert.equal(c.a[0].replace(/\?_=\d+$/, ''), url);
    const opciones = c.a[1] || {};
    assert.equal(opciones.method || 'GET', metodo);
    comprobar(r, opciones);
  });
  test(`productosService.${funcion}: propaga ${statuses.join('/')} y el fallo de red`, async () => {
    for (const status of statuses) {
      const error = fallo(status);
      prepararRed(null, error);
      await assert.rejects(() => s[funcion](...args), (e) => e === error);
    }
    const red = new Error('Failed to fetch');
    prepararRed(null, red);
    await assert.rejects(() => s[funcion](...args), (e) => e === red);
  });
}

test('productosService.exportarProductosExcel: respuesta no ok lanza el msg del servidor', async () => {
  prepararRed({ ok: false, json: async () => ({ msg: 'no se pudo ficticio' }) });
  await assert.rejects(() => s.exportarProductosExcel({ productoIds: [ID] }), /no se pudo ficticio/);
  const [c] = llamadasSerializadas();
  assert.deepEqual([c.a[0], c.a[1].method, c.a[1].responseType], [`${P}/admin/exportar/excel`, 'POST', 'raw']);
});

test('listados de catálogo derivados piden el catálogo público', async () => {
  for (const [funcion, args, url] of [
    ['listarParaHome', [ID], `${P}/catalogo?categoria=${ID}&destacado=true`],
    ['listarParaCatalogo', [], `${P}/catalogo?destacado=true`],
    ['listarParaCatalogoCategorias', [[ID, ID]], `${P}/catalogo?categoria=${ID}`],
    ['listarIdsCategoriasConDestacados', [[]], `${P}/catalogo?destacado=true`],
  ]) {
    prepararRed(dato([]));
    await s[funcion](...args);
    assert.deepEqual(llamadasSerializadas().map((c) => c.a[0]), [url], funcion);
  }
});
