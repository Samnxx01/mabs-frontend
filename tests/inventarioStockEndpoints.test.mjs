// Contrato de los services del frontend con los endpoints que mueven stock (kardex, cierre, ledger, ajustes,
// transmisión DIAN). Red SIMULADA (tests/helpers/bundleServicio.mjs): URL, método, body, mapeo y propagación de error.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const { default: s } = await cargarServicio('src/app/services/inventarioService.ts');
const B = '/api/inventario';
const fallo = (status) => Object.assign(new Error(`[${status}] mensaje del servidor`), { status });
const DATO = { sku: 'X' };
const ok = { ok: true, msg: 'listo', data: DATO };
const lista = { ok: true, total: 1, data: [DATO] };
const ESCRITURA = [400, 401, 403, 404, 409, 500, 503];
const LECTURA = [401, 403, 500];
const mov = { sku: 'X', bodega: 'UNO', cantidad: 1, documentoRelacionado: { tipo: 'COMPROBANTE_CONTABLE', numero: '1' } };

const CASOS = [
  { fn: 'registrarEntrada', args: [mov], metodo: 'POST', url: `${B}/movimientos/entrada`, body: mov, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'registrarSalida', args: [mov], metodo: 'POST', url: `${B}/movimientos/salida`, body: mov, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'registrarTraslado', args: [mov], metodo: 'POST', url: `${B}/movimientos/traslado`, body: mov, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'registrarReversion', args: ['id1'], metodo: 'POST', url: `${B}/movimientos/reversion/id1`, body: {}, respuesta: ok, esperado: DATO, statuses: ESCRITURA },
  { fn: 'cerrarPeriodo', args: ['2026-01'], metodo: 'POST', url: `${B}/periodos/cerrar`, body: { periodo: '2026-01' }, respuesta: { ok: true, periodosCerrados: ['2026-01'] }, esperado: ['2026-01'], statuses: [400, 401, 403, 409, 500, 503] },
  { fn: 'obtenerStock', args: [{ sku: 'X', bodega: 'UNO' }], metodo: 'GET', url: `${B}/stock?sku=X&bodega=UNO`, respuesta: ok, esperado: DATO, statuses: LECTURA },
  { fn: 'listarKardex', args: [{ sku: 'X' }], metodo: 'GET', url: `${B}/kardex?sku=X`, respuesta: lista, esperado: [DATO], statuses: LECTURA },
  { fn: 'listarKardexPaginado', args: [{ page: 2, limit: 10 }], metodo: 'GET', url: `${B}/kardex?page=2&limit=10`, respuesta: lista, esperado: { data: [DATO], total: 1 }, statuses: LECTURA },
  { fn: 'obtenerLedgerPorInvoice', args: ['a b'], metodo: 'GET', url: `${B}/ledger/by-invoice/a%20b`, respuesta: ok, esperado: DATO, statuses: [400, 401, 403, 500] },
  { fn: 'listarAjustes', args: [], metodo: 'GET', url: `${B}/ajustes`, respuesta: lista, esperado: [DATO], statuses: LECTURA },
  { fn: 'listarAjustesPaginado', args: [{ page: 1, limit: 5 }], metodo: 'GET', url: `${B}/ajustes?page=1&limit=5`, respuesta: { ...lista, resumen: { pendientes: 3 } }, esperado: { data: [DATO], total: 1, pendientes: 3 }, statuses: LECTURA },
  { fn: 'listarComprobantesEntradaAjustes', args: [], metodo: 'GET', url: `${B}/ajustes/comprobantes-entrada`, respuesta: lista, esperado: [DATO], statuses: LECTURA },
  { fn: 'solicitarAjuste', args: [mov], metodo: 'POST', url: `${B}/ajustes`, body: mov, respuesta: ok, esperado: { data: DATO, msg: 'listo' }, statuses: ESCRITURA },
  { fn: 'aprobarAjuste', args: ['id1'], metodo: 'POST', url: `${B}/ajustes/id1/aprobar`, respuesta: ok, esperado: { data: DATO, msg: 'listo' }, statuses: ESCRITURA },
  { fn: 'rechazarAjuste', args: ['id1', 'motivo'], metodo: 'POST', url: `${B}/ajustes/id1/rechazar`, body: { motivoRechazo: 'motivo' }, respuesta: ok, esperado: { data: DATO, msg: 'listo' }, statuses: ESCRITURA },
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

const movimientos = await cargarServicio('src/app/services/inventario/inventarioMovimientosService.ts');
test('traslado desde el formulario DEFECTO: envia TRASLADO_BODEGA, tipo que el ledger del backend rechaza', async () => {
  prepararRed(ok);
  await movimientos.registrarTrasladoDesdeFormulario(
    { sku: 'X', bodega: 'UNO', bodegaDestino: 'DOS', documentoTipo: '', documentoNumero: 'TR-1', motivo: 'OTRO', tipoMovimientoConfigId: 't' }, 1, 'OTRO',
  );
  assert.equal(llamadasSerializadas()[0].a[1].body.documentoRelacionado.tipo, 'TRASLADO_BODEGA');
});
