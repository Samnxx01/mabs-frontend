// Contrato de services/compras/notaCompraService con /api/inventario/compras/notas. La red va SIMULADA
// (tests/helpers/bundleServicio.mjs): por cada llamada se comprueba URL, método, body, mapeo del éxito y cada status.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const BASE = '/api/inventario/compras/notas';
const ID = '64b0000000000000000000a1';
const fallo = (status) => Object.assign(new Error(`[${status}] mensaje del servidor`), { status });
const s = await cargarServicio('src/app/services/compras/notaCompraService.ts');

const NOTA = { iud: ID, numero: 'NCC-1', estadoCodigo: 'BORRADOR', historialEstados: [] };
const CONCEPTO = { iud: ID, codigo: 'NC_X', activo: true };
let corrida = 0;

const CASOS = [
  { nombre: `GET ${BASE}`, ejecutar: () => s.listarNotas({ naturaleza: 'CREDITO', page: 2, limit: 20 }), url: `${BASE}?naturaleza=CREDITO&page=2&limit=20`, metodo: 'GET', statuses: [401, 500],
    respuesta: { ok: true, total: 21, data: [NOTA] }, comprobar: (r) => { assert.equal(r.items.length, 1); assert.equal(r.page, 2); assert.equal(r.hayMas, false); } },
  { nombre: `GET ${BASE}/{id}`, ejecutar: () => s.obtenerNota(ID), url: `${BASE}/${ID}`, metodo: 'GET', statuses: [400, 401, 404, 500],
    respuesta: { ok: true, data: NOTA, transicionesPermitidas: [] }, comprobar: (r) => assert.equal(r.numero, 'NCC-1') },
  { nombre: `POST ${BASE}/importar-xml`, ejecutar: () => s.importarXmlNota({ xml: `<CreditNote>${corrida += 1}</CreditNote>`, facturaProveedorId: ID }), url: `${BASE}/importar-xml`, metodo: 'POST', statuses: [400, 401, 404, 409, 500, 503],
    respuesta: { ok: true, inconsistente: true, errores: [{ codigo: 'DIAN_NIT_EMISOR', mensaje: 'x' }], data: NOTA },
    comprobar: (r, o) => { assert.equal(r.inconsistente, true); assert.equal(r.errores[0].codigo, 'DIAN_NIT_EMISOR'); assert.equal(o.body.facturaProveedorId, ID); assert.ok(o.headers['Idempotency-Key']); } },
  { nombre: `POST ${BASE}`, ejecutar: () => s.crearNotaAjuste({ ordenCompraId: ID, conceptoCodigo: 'NC_X', valorGlobal: 50 }), url: BASE, metodo: 'POST', statuses: [400, 401, 404, 409, 500, 503],
    respuesta: { ok: true, data: NOTA }, comprobar: (r, o) => { assert.equal(r.numero, 'NCC-1'); assert.equal(o.body.ordenCompraId, ID); assert.ok(o.headers['Idempotency-Key']); } },
  { nombre: `POST ${BASE}/{id}/acciones/{accion}`, ejecutar: () => s.ejecutarAccionNota({ id: ID, accion: 'APLICAR' }), url: `${BASE}/${ID}/acciones/aplicar`, metodo: 'POST', statuses: [400, 401, 404, 409, 500, 503],
    respuesta: { ok: true, data: { ...NOTA, estadoCodigo: 'APLICADA' } }, comprobar: (r, o) => { assert.equal(r.estadoCodigo, 'APLICADA'); assert.deepEqual(o.body, {}); assert.ok(o.headers['Idempotency-Key']); } },
  { nombre: `GET ${BASE}/facturas/{facturaProveedorId}/resumen`, ejecutar: () => s.obtenerResumenFactura(ID), url: `${BASE}/facturas/${ID}/resumen`, metodo: 'GET', statuses: [400, 401, 404, 500],
    respuesta: { ok: true, data: { valorOriginal: 100, creditos: 10, debitos: 0, saldoNeto: 90, notas: [NOTA] } }, comprobar: (r) => { assert.equal(r.saldoNeto, 90); assert.equal(r.notas.length, 1); } },
  { nombre: `GET ${BASE}/config/conceptos`, ejecutar: () => s.listarConceptos(), url: `${BASE}/config/conceptos`, metodo: 'GET', statuses: [401, 500],
    respuesta: { ok: true, total: 1, data: [CONCEPTO] }, comprobar: (r) => assert.deepEqual([r.length, r[0].activo], [1, true]) },
  { nombre: `POST ${BASE}/config/conceptos`, ejecutar: () => s.guardarConcepto(null, { codigo: 'NC_X', nombre: 'N', naturaleza: 'CREDITO' }), url: `${BASE}/config/conceptos`, metodo: 'POST', statuses: [400, 401, 409, 500, 503],
    respuesta: { ok: true, data: CONCEPTO }, comprobar: (r, o) => { assert.equal(r.datos.codigo, 'NC_X'); assert.equal(o.body.naturaleza, 'CREDITO'); } },
  { nombre: `PUT ${BASE}/config/conceptos/{id}`, ejecutar: () => s.guardarConcepto(ID, { nombre: 'Otro' }), url: `${BASE}/config/conceptos/${ID}`, metodo: 'PUT', statuses: [400, 401, 404, 409, 500, 503],
    respuesta: { ok: true, data: CONCEPTO }, comprobar: (r, o) => assert.equal(o.body.nombre, 'Otro') },
  { nombre: `PATCH ${BASE}/config/conceptos/{id}`, ejecutar: () => s.cambiarActivoConcepto(ID, false), url: `${BASE}/config/conceptos/${ID}`, metodo: 'PATCH', statuses: [400, 401, 404, 500, 503],
    respuesta: { ok: true, data: { ...CONCEPTO, activo: false } }, comprobar: (r, o) => { assert.equal(r.activo, false); assert.deepEqual(o.body, { activo: false }); } },
];

for (const caso of CASOS) {
  test(`${caso.nombre}: URL, método, body y mapeo del éxito`, async () => {
    prepararRed(caso.respuesta);
    const r = await caso.ejecutar();
    const [c] = llamadasSerializadas();
    assert.equal(c.a[0], caso.url);
    assert.equal(c.a[1].method, caso.metodo);
    caso.comprobar(r, c.a[1]);
  });
  for (const status of caso.statuses) {
    test(`${caso.nombre} -> ${status}: lanza ErrorCompras con el status`, async () => {
      prepararRed(null, fallo(status));
      await assert.rejects(caso.ejecutar, (e) => e.name === 'ErrorCompras' && e.status === status && e.message.length > 0);
    });
  }
  test(`${caso.nombre} -> fallo de red: lanza ErrorCompras con status 0`, async () => {
    prepararRed(null, new Error('Network Error'));
    await assert.rejects(caso.ejecutar, (e) => e.name === 'ErrorCompras' && e.status === 0);
  });
}

test('detalle de nota: pide la nota y después las transiciones de su estado (cascada actual)', async () => {
  prepararRed({ ok: true, data: NOTA });
  await s.obtenerDetalleNota(ID).catch(() => undefined);
  const urls = llamadasSerializadas().map((c) => c.a[0]);
  assert.deepEqual(urls, [`${BASE}/${ID}`, '/api/inventario/compras/devoluciones/config/transiciones/permitidas?estadoCodigo=BORRADOR&dominio=NOTA_COMPRA']);
});
