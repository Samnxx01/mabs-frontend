// Contrato de services/inventarioService con los catálogos de ajuste, las bodegas, los tipos de movimiento y las unidades de medida. La red va SIMULADA
// (tests/helpers/bundleServicio.mjs): por cada llamada se comprueba URL, método, body, mapeo del éxito y cada status.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const { default: s } = await cargarServicio('src/app/services/inventarioService.ts');
const AJ = '/api/inventario/ajustes';
const BO = '/api/inventario/bodegas';
const fallo = (status) => Object.assign(new Error(`[${status}] mensaje del servidor`), { status });
const REG = { codigo: 'X', nombre: 'Ficticio', estado: true };
const lista = { ok: true, total: 1, data: [REG] };
const uno = { ok: true, msg: 'listo', data: REG };

const LECTURA = [401, 500];
const ALTA = [400, 401, 403, 409, 500, 503];
const CAMBIO = [400, 401, 403, 404, 409, 500, 503];
const BAJA = [401, 403, 404, 409, 500, 503];

const CASOS = [];
for (const [seg, nombres] of [
  ['tipos', ['listarTiposAjuste', 'listarTiposAjusteAdmin', 'crearTipoAjuste', 'actualizarTipoAjuste', 'eliminarTipoAjuste']],
  ['causales', ['listarCausalesAjuste', 'listarCausalesAjusteAdmin', 'crearCausalAjuste', 'actualizarCausalAjuste', 'eliminarCausalAjuste']],
]) {
  const [activos, admin, crear, actualizar, eliminar] = nombres;
  const cuerpo = { nombre: 'Ficticio' };
  CASOS.push(
    { fn: activos, args: [], metodo: 'GET', url: `${AJ}/${seg}`, statuses: LECTURA, respuesta: lista, esperado: [REG] },
    { fn: admin, args: [], metodo: 'GET', url: `${AJ}/${seg}/admin`, statuses: LECTURA, respuesta: lista, esperado: [REG] },
    { fn: crear, args: [cuerpo], metodo: 'POST', url: `${AJ}/${seg}`, body: cuerpo, statuses: ALTA, respuesta: uno, esperado: { data: REG, msg: 'listo' } },
    { fn: actualizar, args: ['A B', cuerpo], metodo: 'PUT', url: `${AJ}/${seg}/A%20B`, body: cuerpo, statuses: CAMBIO, respuesta: uno, esperado: { data: REG, msg: 'listo' } },
    { fn: eliminar, args: ['A B'], metodo: 'DELETE', url: `${AJ}/${seg}/A%20B`, statuses: BAJA, respuesta: uno, esperado: { data: REG, msg: 'listo' } },
  );
}
CASOS.push(
  { fn: 'listarBodegas', args: [], metodo: 'GET', url: BO, statuses: LECTURA, respuesta: lista, esperado: [REG] },
  { fn: 'crearBodega', args: [{ nombre: 'N' }], metodo: 'POST', url: BO, body: { nombre: 'N' }, statuses: ALTA, respuesta: uno, esperado: REG },
  { fn: 'actualizarBodega', args: ['id1', { estado: false }], metodo: 'PUT', url: `${BO}/id1`, body: { estado: false }, statuses: CAMBIO, respuesta: uno, esperado: REG },
  { fn: 'eliminarBodega', args: ['id1'], metodo: 'DELETE', url: `${BO}/id1`, statuses: [400, ...BAJA], respuesta: { ok: true }, esperado: undefined },
  { fn: 'listarTiposMovimientoAdmin', args: [], metodo: 'GET', url: '/api/inventario/tipos-movimiento/admin', statuses: LECTURA, respuesta: lista, esperado: [REG] },
);

// Tipos de movimiento, tipos de unidad y unidades de medida.
const TM = '/api/inventario/tipos-movimiento';
const TU = '/api/inventario/tipos-unidad-medida';
const UM = '/api/inventario/unidades-medida';
const cuerpoBase = { codigo: 'X', nombre: 'Ficticio' };
CASOS.push(
  { fn: 'listarTiposMovimiento', args: [{ naturaleza: 'SALIDA' }], metodo: 'GET', url: `${TM}?naturaleza=SALIDA`, statuses: [401, 409, 500, 503], respuesta: lista, esperado: [REG] },
  { fn: 'crearTipoMovimiento', args: [cuerpoBase], metodo: 'POST', url: TM, body: cuerpoBase, statuses: [...ALTA], respuesta: uno, esperado: REG },
  { fn: 'actualizarTipoMovimiento', args: ['id1', cuerpoBase], metodo: 'PUT', url: `${TM}/id1`, body: cuerpoBase, statuses: [...CAMBIO], respuesta: uno, esperado: REG },
  { fn: 'eliminarTipoMovimiento', args: ['id1'], metodo: 'DELETE', url: `${TM}/id1`, statuses: [400, ...BAJA], respuesta: { ok: true }, esperado: undefined },
  { fn: 'listarTiposUnidadMedida', args: [], metodo: 'GET', url: `${TU}/admin`, statuses: [401, 409, 500, 503], respuesta: lista, esperado: [REG] },
  { fn: 'crearTipoUnidadMedida', args: [cuerpoBase], metodo: 'POST', url: TU, body: cuerpoBase, statuses: [...ALTA], respuesta: uno, esperado: REG },
  { fn: 'listarUnidadesMedida', args: [], metodo: 'GET', url: UM, statuses: [401, 409, 500, 503], respuesta: lista, esperado: [REG] },
  { fn: 'listarUnidadesMedidaAdmin', args: [], metodo: 'GET', url: `${UM}/admin`, statuses: [401, 409, 500, 503], respuesta: lista, esperado: [REG] },
  { fn: 'crearUnidadMedida', args: [cuerpoBase], metodo: 'POST', url: UM, body: cuerpoBase, statuses: [...ALTA], respuesta: uno, esperado: REG },
  { fn: 'actualizarUnidadMedida', args: ['id1', cuerpoBase], metodo: 'PUT', url: `${UM}/id1`, body: cuerpoBase, statuses: [...CAMBIO], respuesta: uno, esperado: REG },
  { fn: 'eliminarUnidadMedida', args: ['id1'], metodo: 'DELETE', url: `${UM}/id1`, statuses: [400, ...BAJA], respuesta: { ok: true }, esperado: undefined },
);

for (const caso of CASOS) {
  const nombre = `${caso.metodo} ${caso.url}`;
  test(`${nombre} (${caso.fn}): URL, método, body y mapeo del éxito`, async () => {
    prepararRed(caso.respuesta);
    const r = await s[caso.fn](...caso.args);
    const llamadas = llamadasSerializadas();
    assert.equal(llamadas.length, 1);
    assert.equal(llamadas[0].a[0], caso.url);
    assert.equal(llamadas[0].a[1].method, caso.metodo);
    assert.deepEqual(llamadas[0].a[1].body, caso.body);
    assert.deepEqual(r, caso.esperado);
  });
  // Los services no traducen errores: el status y el mensaje llegan intactos a quien llama (hook o pantalla).
  // Además de los propios del endpoint: los de los middlewares globales de /api (permisos, límite y bloqueo).
  const globales = [403, 429, ...(caso.metodo === 'GET' ? [] : [423])];
  for (const status of [...new Set([...caso.statuses, ...globales])]) {
    test(`${nombre} -> ${status}: propaga el error del cliente HTTP`, async () => {
      const error = fallo(status);
      prepararRed(null, error);
      await assert.rejects(() => s[caso.fn](...caso.args), (e) => e === error);
    });
  }
  test(`${nombre} -> fallo de red: propaga el error`, async () => {
    const error = new Error('Network Error');
    prepararRed(null, error);
    await assert.rejects(() => s[caso.fn](...caso.args), (e) => e === error);
  });
}
