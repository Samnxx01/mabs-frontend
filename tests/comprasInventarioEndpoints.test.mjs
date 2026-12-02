// Contrato de los services del frontend con los endpoints de compras de inventario (recepciones, ordenes, proveedores,
// comprobantes de entrada y revision de movimiento). Red SIMULADA (tests/helpers/bundleServicio.mjs): URL, método, body,
// mapeo de la respuesta y propagación de cada status documentado en el Swagger del backend (401, 403, 404, 409, 500, 503 y red).
// El endpoint POST /api/inventario/compras/facturas/xml NO tiene función en el frontend (ver reporte).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const { default: s } = await cargarServicio('src/app/services/inventarioService.ts');
const B = '/api/inventario/compras';
const fallo = (status) => Object.assign(new Error(`[${status}] mensaje del servidor`), { status });
const DATO = { _id: 'x1' };
const ok = { ok: true, msg: 'listo', data: DATO };
const lista = { ok: true, total: 1, data: [DATO] };
const ESCRITURA = [400, 401, 403, 404, 409, 500, 503];
const LECTURA = [400, 401, 403, 404, 500, 503];

const CASOS = [
  // Recepciones
  { fn: 'obtenerDetalleComprobanteEntrada', args: ['r 1'], metodo: 'GET', url: `${B}/recepciones/r%201/detalle`, respuesta: ok, esperado: DATO, statuses: LECTURA },
  { fn: 'actualizarComprobanteEntradaPendiente', args: ['r1', { items: [{ sku: 'X', cantidadRecibida: 2 }] }], metodo: 'PUT', url: `${B}/recepciones/r1`, body: { items: [{ sku: 'X', cantidadRecibida: 2 }] }, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'confirmarRecepcionOrdenCompra', args: ['r1'], metodo: 'POST', url: `${B}/recepciones/r1/confirmar`, body: {}, respuesta: { ...ok, data: { aplicoKardex: false } }, esperado: { aplicoKardex: false, msg: 'listo' }, statuses: ESCRITURA },
  { fn: 'registrarKardexRecepcionOrdenCompra', args: ['r1'], metodo: 'POST', url: `${B}/recepciones/r1/kardex`, body: {}, respuesta: { ...ok, data: { aplicoKardex: true } }, esperado: { aplicoKardex: true, msg: 'listo' }, statuses: ESCRITURA },
  { fn: 'anularRecepcionOrdenCompra', args: ['r1', 'Error de digitacion'], metodo: 'POST', url: `${B}/recepciones/r1/anular`, body: { justificacion: 'Error de digitacion' }, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  // Ordenes
  { fn: 'listarOrdenesCompraPaginado', args: [{ page: 2, limit: 25, sku: 'X' }], metodo: 'GET', url: `${B}/ordenes?page=2&limit=25&sku=X`, respuesta: lista, esperado: { data: [DATO], total: 1 }, statuses: LECTURA },
  { fn: 'listarOrdenesCompra', args: [{ limit: 5 }], metodo: 'GET', url: `${B}/ordenes?limit=5`, respuesta: lista, esperado: [DATO], statuses: LECTURA },
  { fn: 'obtenerOrdenCompra', args: ['o1'], metodo: 'GET', url: `${B}/ordenes/o1`, respuesta: ok, esperado: DATO, statuses: LECTURA },
  { fn: 'revisarOrdenCompra', args: ['o1'], metodo: 'GET', url: `${B}/ordenes/o1/revision`, respuesta: ok, esperado: DATO, statuses: LECTURA },
  { fn: 'sincronizarProveedorOrdenCompra', args: ['o1'], metodo: 'POST', url: `${B}/ordenes/o1/sincronizar-proveedor`, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'revisarMovimientoCompra', args: ['m1'], metodo: 'GET', url: `${B}/movimientos/m1/revision`, respuesta: ok, esperado: DATO, statuses: LECTURA },
  { fn: 'obtenerConciliacionOrdenCompra', args: ['o1'], metodo: 'GET', url: `${B}/ordenes/o1/conciliacion`, respuesta: ok, esperado: DATO, statuses: LECTURA },
  { fn: 'obtenerSiguienteNumeroOrdenCompra', args: [], metodo: 'GET', url: `${B}/ordenes/siguiente-numero`, respuesta: ok, esperado: DATO, statuses: [401, 403, 409, 500, 503] },
  { fn: 'crearOrdenCompra', args: [{ concepto: 'c', proveedor: { nombre: 'P', nit: '1' }, items: [] }], metodo: 'POST', url: `${B}/ordenes`, body: { concepto: 'c', proveedor: { nombre: 'P', nit: '1' }, items: [] }, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'actualizarOrdenCompra', args: ['o1', { justificacion: 'j', proveedor: { nombre: 'P', nit: '1' }, items: [] }], metodo: 'PUT', url: `${B}/ordenes/o1`, body: { justificacion: 'j', proveedor: { nombre: 'P', nit: '1' }, items: [] }, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'confirmarOrdenCompra', args: ['o1'], metodo: 'POST', url: `${B}/ordenes/o1/confirmar`, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'eliminarOrdenCompra', args: ['o1', { justificacion: 'j', confirmarCasoOmiso: true }], metodo: 'DELETE', url: `${B}/ordenes/o1`, body: { justificacion: 'j', confirmarCasoOmiso: true }, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'registrarRecepcionOrdenCompra', args: ['o1', { numeroRecepcion: 'R', items: [] }], metodo: 'POST', url: `${B}/ordenes/o1/recepciones`, body: { numeroRecepcion: 'R', items: [] }, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  // Comprobantes de entrada
  { fn: 'listarComprobantesEntradaMovimientos', args: [50], metodo: 'GET', url: `${B}/comprobantes-entrada?limit=50`, respuesta: lista, esperado: [DATO], statuses: [401, 403, 500, 503] },
  // Proveedores y tipos
  { fn: 'listarProveedoresCompra', args: [], metodo: 'GET', url: `${B}/proveedores`, respuesta: lista, esperado: [DATO], statuses: [401, 403, 500] },
  { fn: 'crearProveedorCompra', args: [{ nombre: 'P', nit: '1' }], metodo: 'POST', url: `${B}/proveedores`, body: { nombre: 'P', nit: '1' }, respuesta: ok, esperado: DATO, statuses: [400, 401, 403, 500] },
  { fn: 'actualizarProveedorCompra', args: ['p1', { nombre: 'P', nit: '1' }], metodo: 'PUT', url: `${B}/proveedores/p1`, body: { nombre: 'P', nit: '1' }, respuesta: ok, esperado: DATO, statuses: [400, 401, 403, 404, 500] },
  { fn: 'listarResponsabilidadesProveedor', args: ['p 1'], metodo: 'GET', url: `${B}/proveedores/p%201/responsabilidades`, respuesta: lista, esperado: [DATO], statuses: [400, 401, 403, 500] },
  { fn: 'guardarResponsabilidadesProveedor', args: ['p1', ['O-13']], metodo: 'PUT', url: `${B}/proveedores/p1/responsabilidades`, body: { responsabilidades: ['O-13'] }, respuesta: ok, esperado: { msg: 'listo' }, statuses: [400, 401, 403, 404, 500] },
  { fn: 'listarTiposProveedor', args: [], metodo: 'GET', url: `${B}/proveedores/tipos`, respuesta: lista, esperado: [DATO], statuses: [401, 403, 500] },
  { fn: 'crearTipoProveedor', args: [{ nombre: 'N' }], metodo: 'POST', url: `${B}/proveedores/tipos`, body: { nombre: 'N' }, respuesta: ok, esperado: DATO, statuses: [400, 401, 403, 409, 500] },
  { fn: 'actualizarTipoProveedor', args: ['t1', { nombre: 'N2' }], metodo: 'PUT', url: `${B}/proveedores/tipos/t1`, body: { nombre: 'N2' }, respuesta: ok, esperado: DATO, statuses: [400, 401, 403, 404, 409, 500] },
];
// Las funciones que no devuelven dato (DELETE) se comprueban aparte: solo URL, método y propagación del error.
const SIN_RESPUESTA = [
  { fn: 'eliminarProveedorCompra', args: ['p1'], url: `${B}/proveedores/p1`, statuses: [400, 401, 403, 404, 500] },
  { fn: 'eliminarTipoProveedor', args: ['t1'], url: `${B}/proveedores/tipos/t1`, statuses: [400, 401, 403, 404, 500] },
];

for (const caso of CASOS) {
  test(`${caso.fn} -> éxito: ${caso.metodo} ${caso.url}`, async () => {
    prepararRed(caso.respuesta);
    assert.deepEqual(await s[caso.fn](...caso.args), caso.esperado);
    const [llamada, ...resto] = llamadasSerializadas();
    assert.equal(resto.length, 0);
    const [url, opciones] = llamada.a;
    assert.deepEqual([url, opciones.method, opciones.body], [caso.url, caso.metodo, caso.body]);
  });
  test(`${caso.fn} -> propaga ${caso.statuses.join('/')} y fallo de red sin reintentar`, async () => {
    for (const error of [...caso.statuses.map(fallo), new TypeError('Failed to fetch')]) {
      prepararRed(null, error);
      await assert.rejects(() => s[caso.fn](...caso.args), (e) => e === error);
      assert.equal(llamadasSerializadas().length, 1);
    }
  });
}
for (const caso of SIN_RESPUESTA) {
  test(`${caso.fn} -> éxito: DELETE ${caso.url} y propaga ${caso.statuses.join('/')} y red`, async () => {
    prepararRed(ok);
    await s[caso.fn](...caso.args);
    const [url, opciones] = llamadasSerializadas()[0].a;
    assert.deepEqual([url, opciones.method], [caso.url, 'DELETE']);
    for (const error of [...caso.statuses.map(fallo), new TypeError('Failed to fetch')]) {
      prepararRed(null, error);
      await assert.rejects(() => s[caso.fn](...caso.args), (e) => e === error);
    }
  });
}

test('importarOrdenesCompraJson -> POST multipart con el campo archivo y mapeo { total, ordenes }', async () => {
  prepararRed({ ok: true, total: 2, ordenes: [DATO, DATO] });
  const archivo = new Blob(['{}'], { type: 'application/json' });
  const r = await s.importarOrdenesCompraJson(archivo);
  assert.deepEqual([r.total, r.ordenes.length], [2, 2]);
  const [url, opciones] = llamadasSerializadas()[0].a;
  assert.deepEqual([url, opciones.method], [`${B}/ordenes/importar-json`, 'POST']);
  // El registro serializa el cuerpo; el original enviado es un FormData con el campo archivo.
  const original = globalThis.__calls[0].a[1].body;
  assert.ok(original instanceof FormData);
  assert.ok(original.has('archivo'));
  prepararRed({ ok: true });
  assert.deepEqual(await s.importarOrdenesCompraJson(archivo), { total: 0, ordenes: [] });
  for (const status of [400, 401, 403, 409, 413, 500, 503]) {
    const error = fallo(status);
    prepararRed(null, error);
    await assert.rejects(() => s.importarOrdenesCompraJson(archivo), (e) => e === error);
  }
});

test('descargarPlantillaImportacionOrdenes -> GET con responseType raw; si la respuesta no es ok lanza el msg del servidor', async () => {
  prepararRed({ ok: false, json: async () => ({ msg: 'formato debe ser xlsx o json.' }) });
  await assert.rejects(() => s.descargarPlantillaImportacionOrdenes('pdf'), /formato debe ser xlsx o json\./);
  const [url, opciones] = llamadasSerializadas()[0].a;
  assert.deepEqual([url, opciones.method, opciones.responseType], [`${B}/ordenes/importar-json/plantilla?formato=pdf`, 'GET', 'raw']);
  prepararRed({ ok: false, json: async () => { throw new Error('sin cuerpo'); } });
  await assert.rejects(() => s.descargarPlantillaImportacionOrdenes('xlsx'), /No se pudo descargar la plantilla\./);
  const error = fallo(401);
  prepararRed(null, error);
  await assert.rejects(() => s.descargarPlantillaImportacionOrdenes('xlsx'), (e) => e === error);
});

test('listarOrdenesCompraCompletas -> recorre las páginas de 100 hasta completar el total (sin truncar)', async () => {
  const pagina = (n) => Array.from({ length: n }, (_, i) => ({ _id: `o${i}` }));
  const respuestas = [{ ok: true, total: 120, data: pagina(100) }, { ok: true, total: 120, data: pagina(20) }];
  prepararRed(null);
  globalThis.__resp = undefined;
  let i = 0;
  Object.defineProperty(globalThis, '__resp', { configurable: true, get: () => respuestas[Math.min(i++, respuestas.length - 1)] });
  try {
    const todas = await s.listarOrdenesCompraCompletas();
    assert.equal(todas.length, 120);
    const urls = llamadasSerializadas().map((l) => l.a[0]);
    assert.deepEqual(urls, [`${B}/ordenes?page=1&limit=100`, `${B}/ordenes?page=2&limit=100`], 'peticiones en cascada: cada página espera a la anterior');
  } finally {
    Object.defineProperty(globalThis, '__resp', { configurable: true, writable: true, value: undefined });
  }
});

test('obtenerDetalleComprobanteEntrada -> comparte la petición en curso del mismo id (sin duplicados simultáneos)', async () => {
  prepararRed(ok);
  const [a, b] = await Promise.all([s.obtenerDetalleComprobanteEntrada('r9'), s.obtenerDetalleComprobanteEntrada('r9')]);
  assert.deepEqual([a, b], [DATO, DATO]);
  assert.equal(llamadasSerializadas().length, 1);
  await s.obtenerDetalleComprobanteEntrada('r9');
  assert.equal(llamadasSerializadas().length, 2, 'una vez resuelta no hay caché: una llamada nueva vuelve a pedir');
});

test('POST /api/inventario/compras/facturas/xml -> NO EXISTE función de servicio en el frontend', () => {
  assert.equal(Object.keys(s).filter((nombre) => /xml|factura/i.test(nombre) && /compra|proveedor/i.test(nombre)).length, 0);
});
