// Contrato de los services de la parametrizacion de membresia con el backend. La red va SIMULADA
// (tests/helpers/bundleServicio.mjs): por cada llamada se comprueba URL, metodo, body, mapeo del exito y que cada
// status documentado en Swagger (y el fallo de red) llega sin alterarse al hook que lo traduce en mensaje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const dir = 'src/app/services/admin/';
const conf = await cargarServicio(dir + 'configuracionmembresiaService.ts');
const casos = await cargarServicio(dir + 'membresiaConfiguracionService.ts');
const monedas = await cargarServicio(dir + 'gestionmonedasService.ts');
const zona = await cargarServicio(dir + 'zonacriticaService.ts');
const detalle = await cargarServicio(dir + 'membresiaDetalleDialogService.ts');

const M = '/api/membresia/seguridad';
const PRECIOS = `${M}/crear/parametrizacion/membresia`;
const VIG = `${M}/parametrizacion/membresia/vigencias`;
const TIPOS = `${M}/parametrizacion/tipos-pago`;
const LECTURA = [401, 403, 429, 500];
const ESCRITURA = [400, 401, 403, 404, 409, 423, 429, 500, 503];

const CASOS = [
  [conf, 'getApi', [], 'GET', '/api/monedas/seguridad/listar/monedas', undefined, LECTURA],
  [conf, 'getApi2', [], 'GET', PRECIOS, undefined, LECTURA],
  [conf, 'getApi3', [], 'GET', `${M}/parametrizacion/membresia/opciones-pago`, undefined, LECTURA],
  [conf, 'getApi4', [], 'GET', `${VIG}?soloActivas=true`, undefined, LECTURA],
  [conf, 'getApi5', [false, null, { nombre: 'V', tipo: 'SIN_LIMITE', valor: '1', unidad: 'DIAS' }], 'POST', VIG, { nombre: 'V', tipo: 'SIN_LIMITE', valor: null, unidad: null }, ESCRITURA],
  [conf, 'getApi5', [true, 'id1', { nombre: 'V', tipo: 'CON_LIMITE', valor: '2', unidad: 'DIAS' }], 'PUT', `${VIG}/id1`, { nombre: 'V', tipo: 'CON_LIMITE', valor: 2, unidad: 'DIAS' }, ESCRITURA],
  [conf, 'deleteApi', [{ id: 'id1' }], 'DELETE', `${VIG}/id1`, undefined, ESCRITURA],
  [conf, 'getMembresiaSeguridadAprobacionEfectivoOpciones', [], 'GET', `${M}/aprobacion-efectivo/opciones`, undefined, LECTURA],
  [conf, 'getMembresiaSeguridadParametrizacionTiposPago', ['', { nombre: ' Anual ' }], 'POST', TIPOS, { codigo: '[undefined]', nombre: 'Anual', descripcion: '', duracionHoras: null, estado: true }, ESCRITURA],
  [conf, 'getMembresiaSeguridadParametrizacionTiposPago', ['A B', { nombre: 'A', duracionHoras: 5, estado: false }], 'PUT', `${TIPOS}/A%20B`, { codigo: 'A B', nombre: 'A', descripcion: '', duracionHoras: 5, estado: false }, ESCRITURA],
  [conf, 'deleteMembresiaSeguridadParametrizacionTiposPago', [{ codigo: 'A B' }], 'DELETE', `${TIPOS}/A%20B`, undefined, ESCRITURA],
  [conf, 'deleteApi2', [{ id: 'id1' }], 'DELETE', `${M}/eliminar/parametrizacion/membresia/id1`, undefined, ESCRITURA],
  [conf, 'putApi', [{ id: 'id1', esPrecioDefault: false }], 'PUT', `${PRECIOS}/id1`, { esPrecioDefault: true }, ESCRITURA],
  [conf, 'getApi6', [{ id: 'id1' }], 'GET', `${PRECIOS}/id1`, undefined, [400, 401, 403, 404, 429, 500]],
  [conf, 'postApi', [{ nombreMembresia: 'P' }], 'POST', `${PRECIOS}/moneda`, { nombreMembresia: 'P' }, ESCRITURA],
  [conf, 'putApi2', ['id1', { descripcion: 'd' }], 'PUT', `${PRECIOS}/id1`, { descripcion: 'd' }, ESCRITURA],
  [monedas, 'getApi', [], 'GET', '/api/monedas/seguridad/listar/monedas', undefined, LECTURA],
  [monedas, 'postMonedasSeguridadCrearMoneda', [], 'POST', '/api/monedas/seguridad/crear/moneda', undefined, ESCRITURA],
  [monedas, 'putApi', ['id1', 'activoWompi', true], 'PUT', '/api/monedas/seguridad/actualizar/id1', { activoWompi: false }, ESCRITURA],
  [zona, 'getApi', [], 'GET', PRECIOS, undefined, LECTURA],
  [zona, 'getApi2', [], 'GET', '/api/monedas/seguridad/listar/monedas', undefined, LECTURA],
  [zona, 'deleteApi', ['id1'], 'DELETE', `${M}/desactivar/parametrizacion/membresia/id1`, undefined, ESCRITURA],
  [zona, 'deleteApi2', ['id1'], 'DELETE', `${M}/eliminar/parametrizacion/membresia/id1`, undefined, ESCRITURA],
  [zona, 'deleteApi3', ['id1'], 'DELETE', '/api/monedas/seguridad/delete/id1', undefined, ESCRITURA],
  [detalle, 'getApi', ['id1'], 'GET', `${PRECIOS}/id1`, undefined, [400, 401, 403, 404, 429, 500]],
];

for (const [servicio, fn, args, metodo, url, body, statuses] of CASOS) {
  const nombre = `${fn} ${metodo} ${url}`;
  test(`${nombre}: peticion y respuesta`, async () => {
    const respuesta = { ok: true, data: [] };
    prepararRed(respuesta);
    assert.equal(await servicio[fn](...args), respuesta);
    const llamadas = llamadasSerializadas();
    assert.equal(llamadas.length, 1);
    assert.equal(llamadas[0].fn, 'apiFetch');
    assert.equal(llamadas[0].a[0], url);
    assert.equal(llamadas[0].a[1].method, metodo);
    assert.deepEqual(llamadas[0].a[1].body, body);
  });
  test(`${nombre}: propaga ${statuses.join(', ')} y fallo de red`, async () => {
    for (const status of [...statuses, 0]) {
      const fallo = Object.assign(new Error(`status ${status}`), { status: status || undefined });
      prepararRed({});
      globalThis.__error = fallo;
      try { await assert.rejects(async () => servicio[fn](...args), (e) => e === fallo); } finally { globalThis.__error = null; }
    }
  });
}

test('casos de uso: monedas habilitadas para Wompi, vigencias con id y opciones de pago', async () => {
  prepararRed({ monedas: [{ iud: 'a', monedas: 'COP', estadoMoneda: true, activoWompi: true }, { iud: 'b', monedas: 'USD', estadoMoneda: true }] });
  assert.deepEqual((await casos.listarMonedasMembresia()).map((m) => m.monedas), ['COP']);
  prepararRed({});
  assert.equal(await casos.listarMonedasMembresia(), null);
  prepararRed({ data: [{ iud: 'v1', nombre: 'V' }] });
  assert.equal((await casos.listarVigenciasMembresia())[0].id, 'v1');
  prepararRed({ data: { tiposPago: [{ codigo: 'M', nombre: 'Mensual' }], metodosPago: [{ codigo: 'CARD' }] } });
  const opciones = await conf.cargarOpcionesPagoMembresia();
  assert.deepEqual([opciones.tiposPago[0].codigo, opciones.metodosPago[0].codigo], ['M', 'CARD']);
});
