import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro } from './helpers/montarHookPuro.mjs';

const ruta = (nombre) => new URL(`../src/app/services/gobernanza/${nombre}.ts`, import.meta.url);
const alta = cargarTsPuro(ruta('altaTenantResultadoVista'), {
  '@/app/services/gobernanza/support/gobernanzaEntityId': { gobernanzaEntityId: (v) => String(v?.iud ?? v ?? '') },
  '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints': { esEndpointCreacionSaDocumento: () => false },
});
const { construirResultadoOperacion } = cargarTsPuro(ruta('resultadoOperacionVista'), {
  '@/app/services/gobernanza/altaTenantResultadoVista': alta,
});
const plano = (valor) => JSON.parse(JSON.stringify(valor));
const selects = {
  tipo_tenant: [{ id: 'pid2_t', label: 'SuperAdmin' }],
  rolesMabs: [{ id: 'pid2_r', label: 'SUPER ADMIN' }],
  apisDominios: [{ id: 'pid2_d1', label: 'Producción' }, { id: 'pid2_d2', label: 'Local' }],
  accionesUsu: [{ id: 'pid2_a', label: 'GET' }, { id: 'pid2_b', label: 'POST' }],
};

test('resume la actualización de un tenant con nombres y sin ids', () => {
  const vista = plano(construirResultadoOperacion(JSON.stringify({
    msg: 'Tenant superAdmin actualizado correctamente',
    data: {
      iud: 'pid2_x', politicasRuntimeIds: [], tipo_tenant: 'pid2_t', rolesMabs: 'pid2_r', estado: true,
      apisDominios: 'pid2_d1', apisDominiosIds: ['pid2_d1', 'pid2_d2'], accionesUsu: ['pid2_a', 'pid2_b', 'pid2_otro'],
      codigoJerarquia: 'SA-0002', codigoPadre: 'SA-0001',
    },
  }), selects));
  assert.equal(vista.tipo, 'exito');
  assert.equal(vista.mensaje, 'Tenant superAdmin actualizado correctamente');
  assert.equal(vista.codigo, 'SA-0002');
  assert.equal(vista.activo, true);
  assert.equal(vista.detalleAbierto, false);
  assert.deepEqual(vista.filas, [
    { etiqueta: 'Depende de', valores: ['SA-0001'] },
    { etiqueta: 'Tipo de tenant', valores: ['SuperAdmin'] },
    { etiqueta: 'Rol', valores: ['SUPER ADMIN'] },
    { etiqueta: 'Dominio principal', valores: ['Producción'] },
    { etiqueta: 'Dominios adicionales', valores: ['Local'] },
    { etiqueta: 'Acciones permitidas', valores: ['GET', 'POST', 'Sin nombre disponible'] },
  ]);
  assert.doesNotMatch(JSON.stringify(vista.filas), /pid2_/);
});

test('limpia el id y la repetición de las etiquetas de los selectores', () => {
  const vista = plano(construirResultadoOperacion(JSON.stringify({ data: { rolesMabs: 'pid2_r', accionesUsu: ['pid2_a'], apisDominios: 'pid2_d' } }), {
    rolesMabs: [{ id: 'pid2_r', label: 'SUPER ADMIN | pid2_Oe1f2kO8-LV_K' }],
    accionesUsu: [{ id: 'pid2_a', label: 'GET (GET)' }],
    apisDominios: [{ id: 'pid2_d', label: 'Local (QA) - https://ejemplo.com' }],
  }));
  assert.deepEqual(vista.filas.map((f) => f.valores[0]), ['SUPER ADMIN', 'Local (QA) - https://ejemplo.com', 'GET']);
});

test('distingue espera, error y operación en curso', () => {
  assert.equal(construirResultadoOperacion(''), null);
  assert.equal(construirResultadoOperacion(undefined), null);
  const curso = construirResultadoOperacion(JSON.stringify({ ok: true, status: 'running' }));
  assert.equal(curso.tipo, 'progreso');
  assert.equal(curso.detalle, '');
  const error = construirResultadoOperacion(JSON.stringify({ ok: false, error: 'Sin permisos' }));
  assert.deepEqual([error.tipo, error.mensaje], ['error', 'Sin permisos']);
});

test('una consulta sin resumen deja sus datos a la vista', () => {
  assert.equal(construirResultadoOperacion(JSON.stringify({ data: [{ nombre: 'a' }] })).detalleAbierto, true);
  assert.equal(construirResultadoOperacion('no es json').detalleAbierto, true);
  assert.equal(construirResultadoOperacion(JSON.stringify({ msg: 'Listo' })).detalleAbierto, false);
});
