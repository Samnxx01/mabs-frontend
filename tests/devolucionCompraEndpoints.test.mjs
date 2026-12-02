// Contrato de services/compras/devolucionCompraService y catalogosDevolucionService con /api/inventario/compras/devoluciones.
// La red va SIMULADA (tests/helpers/bundleServicio.mjs): por cada llamada se comprueba URL, método, body, éxito y cada status.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const B = '/api/inventario/compras/devoluciones';
const C = `${B}/config`;
const ID = '64b0000000000000000000a1';
const fallo = (status) => Object.assign(new Error(`[${status}] mensaje del servidor`), { status });
const s = await cargarServicio('src/app/services/compras/devolucionCompraService.ts');
const c = await cargarServicio('src/app/services/compras/catalogosDevolucionService.ts');

const DEV = { iud: ID, numero: 'DC-1', estadoCodigo: 'BORRADOR', items: [], historialEstados: [] };
const FILA = { iud: ID, codigo: 'M1', nombre: 'Motivo', activo: true };
const LECTURA = [401, 500];
const ESCRITURA = [400, 401, 404, 409, 500, 503];
let n = 0;
const idUnico = () => `64b0000000000000000${String(n += 1).padStart(5, '0')}`;

const caso = (nombre, ejecutar, url, metodo, statuses, respuesta, comprobar = () => {}) => ({ nombre, ejecutar, url, metodo, statuses, respuesta, comprobar });
const CASOS = [
  caso(`GET ${B}`, () => s.listarDevoluciones({ page: 1, limit: 20 }), () => `${B}?page=1&limit=20`, 'GET', [400, ...LECTURA],
    { ok: true, total: 1, page: 1, limit: 20, items: [DEV] }, (r) => assert.deepEqual([r.total, r.items.length, r.paginas], [1, 1, 1])),
  caso(`GET ${B}/{id}`, () => s.obtenerDevolucion(ID), () => `${B}/${ID}`, 'GET', [400, 404, ...LECTURA],
    { ok: true, data: DEV, transicionesPermitidas: [{ accion: 'ENVIAR' }] }, (r) => assert.deepEqual([r.devolucion.numero, r.transiciones[0].slug], ['DC-1', 'enviar'])),
  caso(`GET ${B}/recepciones/{recepcionId}/disponible`, () => s.obtenerDisponibleRecepcion(ID), () => `${B}/recepciones/${ID}/disponible`, 'GET', [400, 404, ...LECTURA],
    { ok: true, data: [{ recepcionItemIndex: 0, sku: 'A', disponible: 3 }] }, (r) => assert.equal(r[0].disponible, 3)),
  caso(`POST ${B}`, () => s.crearDevolucion({ tipoDevolucionId: ID, motivoId: ID, recepcionId: ID, items: [{ recepcionItemIndex: 0, cantidad: 1 }] }), () => B, 'POST', [400, 401, 409, 500, 503],
    { ok: true, data: DEV }, (r, o) => { assert.equal(r.numero, 'DC-1'); assert.equal(o.body.items[0].cantidad, 1); }),
  caso(`PUT ${B}/{id}`, () => s.editarDevolucion(ID, { observacion: 'x' }), () => `${B}/${ID}`, 'PUT', ESCRITURA,
    { ok: true, data: DEV }, (r, o) => assert.deepEqual(o.body, { observacion: 'x' })),
  caso(`GET ${C}/general`, () => c.obtenerConfigGeneral(), () => `${C}/general`, 'GET', [401],
    { ok: true, data: { habilitado: false } }, (r) => assert.deepEqual([r.habilitado, r.metodoCosto], [false, 'COSTO_ORIGEN'])),
  caso(`PUT ${C}/general`, () => c.guardarConfigGeneral({ habilitado: true }), () => `${C}/general`, 'PUT', [400, 401, 500, 503],
    { ok: true, data: { habilitado: true } }, (r, o) => assert.deepEqual(o.body, { habilitado: true })),
  caso(`GET ${C}/flujo/validacion`, () => c.validarFlujo(), () => `${C}/flujo/validacion?dominio=DEVOLUCION_COMPRA`, 'GET', [400, ...LECTURA],
    { ok: true, data: { valido: false, problemas: ['Sin estado inicial'] } }, (r) => assert.deepEqual([r.valido, r.errores], [false, ['Sin estado inicial']])),
];
for (const recurso of ['estados', 'transiciones', 'motivos', 'tipos', 'reglas-aprobacion', 'politicas']) {
  const conDominio = recurso === 'estados' || recurso === 'transiciones';
  const valores = recurso === 'reglas-aprobacion' ? { niveles: '[]' } : { nombre: 'N' };
  CASOS.push(
    caso(`GET ${C}/${recurso}`, () => c.listarCatalogo(recurso, { soloActivos: true }), () => `${C}/${recurso}?${conDominio ? 'dominio=DEVOLUCION_COMPRA&' : ''}soloActivos=true`, 'GET', LECTURA,
      { ok: true, total: 1, data: [FILA] }, (r) => assert.equal(r[0].id, ID)),
    caso(`POST ${C}/${recurso}`, () => c.guardarCatalogo(recurso, null, valores), () => `${C}/${recurso}`, 'POST', [400, 401, 409, 500, 503],
      { ok: true, data: FILA }, (r, o) => { assert.equal(r.id, ID); assert.equal(o.body.dominio, conDominio ? 'DEVOLUCION_COMPRA' : undefined); }),
    caso(`PUT ${C}/${recurso}/{id}`, () => c.guardarCatalogo(recurso, ID, valores), () => `${C}/${recurso}/${ID}`, 'PUT', ESCRITURA,
      { ok: true, data: FILA }, (r) => assert.equal(r.id, ID)),
    caso(`PATCH ${C}/${recurso}/{id}/estado`, () => c.cambiarActivoCatalogo(recurso, ID, false), () => `${C}/${recurso}/${ID}/estado`, 'PATCH', ESCRITURA,
      { ok: true, data: { ...FILA, activo: false } }, (r, o) => assert.equal(o.body.activo, false)),
  );
}
// Acciones contables: comparten promesa por clave, así que cada intento usa un id distinto.
let ultimo = '';
CASOS.push(
  caso(`POST ${B}/{id}/acciones/{accion}`, () => { ultimo = idUnico(); return s.ejecutarAccionDevolucion({ id: ultimo, accion: 'REGISTRAR_NC', comentario: ' ok ', notaCompraId: ID }); },
    () => `${B}/${ultimo}/acciones/registrar-nc`, 'POST', [403, ...ESCRITURA], { ok: true, idempotente: true, data: DEV },
    (r, o) => { assert.equal(r.idempotente, true); assert.deepEqual(o.body, { comentario: 'ok', notaCompraId: ID }); assert.ok(o.headers['Idempotency-Key']); }),
  caso(`POST ${B}/{id}/nota-credito`, () => { ultimo = idUnico(); return s.importarNotaCreditoDevolucion(ultimo, { xml: '<x/>' }); },
    () => `${B}/${ultimo}/nota-credito`, 'POST', ESCRITURA, { ok: true, data: {} }, (r, o) => { assert.equal(o.body.xml, '<x/>'); assert.ok(o.headers['Idempotency-Key']); }),
  caso(`POST ${C}/semilla`, () => c.ejecutarSemilla(), () => `${C}/semilla`, 'POST', [401, 409, 500, 503],
    { ok: true, data: {} }, (r, o) => assert.ok(o.headers['Idempotency-Key'])),
);

for (const x of CASOS) {
  test(`${x.nombre}: URL, método, body y mapeo del éxito`, async () => {
    prepararRed(x.respuesta);
    const r = await x.ejecutar();
    const [llamada] = llamadasSerializadas();
    assert.equal(llamada.a[0], x.url());
    assert.equal(llamada.a[1].method, x.metodo);
    x.comprobar(r, llamada.a[1]);
  });
  for (const status of x.statuses) {
    test(`${x.nombre} -> ${status}: lanza ErrorCompras con el status`, async () => {
      prepararRed(null, fallo(status));
      await assert.rejects(x.ejecutar, (e) => e.name === 'ErrorCompras' && e.status === status && e.message.length > 0);
    });
  }
  test(`${x.nombre} -> fallo de red: lanza ErrorCompras con status 0`, async () => {
    prepararRed(null, new Error('Network Error'));
    await assert.rejects(x.ejecutar, (e) => e.name === 'ErrorCompras' && e.status === 0);
  });
}
