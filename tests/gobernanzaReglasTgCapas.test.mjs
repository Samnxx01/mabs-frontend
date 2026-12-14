import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const reglas = await cargarServicio('src/app/services/gobernanza/reglasTgService.ts');
const acciones = await cargarServicio('src/app/services/gobernanza/accionesVistaService.ts');
const tenant = 'a'.repeat(24);
const vista = 'b'.repeat(24);
const accion = 'c'.repeat(24);

test('reglas TG: crear y actualizar conservan permisos, políticas, tenant y cabecera', async () => {
  const cuerpo = { vistaIds: [vista], accionIds: [accion], politicaIds: ['politica'] };
  for (const [fn, method, path] of [
    ['crearReglaTg', 'POST', '/api/config/tenant/tipo/crear/globales/reglas/jerarquia/roles'],
    ['actualizarReglaTg', 'PUT', '/api/config/tenant/tipo/actualizar/globales/reglas/jerarquia'],
  ]) {
    prepararRed({ msg: 'resultado servidor' });
    const args = method === 'POST' ? [tenant, cuerpo] : ['regla-publica', tenant, cuerpo];
    assert.equal(await reglas[fn](...args), 'resultado servidor');
    const [{ a: [url, options] }] = llamadasSerializadas();
    assert.equal(url, path);
    assert.equal(options.method, method);
    assert.equal(options.body.tenantGlobal, tenant);
    assert.deepEqual(options.body.permisos, [{ vistaId: vista, accionId: [accion] }]);
    assert.deepEqual(options.body.politicasRuntimeIds, ['politica']);
    if (method === 'POST') assert.equal(options.body.contextoDefi, null);
    else assert.equal(options.headers['x-regla-id'], 'regla-publica');
  }
});

test('reglas TG: desactivar y eliminar conservan DELETE y x-regla-id', async () => {
  for (const operation of ['desactivar', 'eliminar']) {
    prepararRed({ msg: 'ok' });
    assert.equal(await reglas[`${operation}ReglaTg`]('regla-publica'), 'ok');
    assert.deepEqual(llamadasSerializadas(), [{ fn: 'apiFetch', a: [
      `/api/config/tenant/tipo/${operation}/globales/reglas/jerarquia`,
      { method: 'DELETE', headers: { 'x-regla-id': 'regla-publica' } },
    ] }]);
  }
});

test('reglas TG: listado conserva ids públicos, selección de tenant y fechas', async () => {
  prepararRed({ data: [{ iud: 'regla-publica', rid: 'r', generacionGlovallNvlRoles: [{ iud: tenant }], recurso: [{ iud: vista }], accionesUsu: [accion], politicasRuntimeIds: ['politica'], updatedAt: '2026-01-01' }] });
  assert.deepEqual(await reglas.listarReglasTg(tenant), [{ xReglaId: 'regla-publica', rid: 'r', tenantGlobalId: tenant, vistaIds: [vista], accionIds: [accion], politicaIds: ['politica'], actualizadaEn: '2026-01-01' }]);
  assert.equal(llamadasSerializadas()[0].a[0], `/api/config/tenant/global/listar/reglas?tenantGlobal=${tenant}`);
});

test('acciones de vista: codifica paths y normaliza métodos sin ocultar errores', async () => {
  prepararRed({ data: { metodos: ['post', 'PUT', 'delete'] } });
  assert.deepEqual(await acciones.obtenerMetodosAccionesVista(['/admin/a b', '/admin/a/crear']), ['POST', 'PUT', 'DELETE']);
  assert.deepEqual(llamadasSerializadas(), [{ fn: 'apiFetch', a: ['/api/seguridad/rutas/mis-acciones?paths=%2Fadmin%2Fa%20b%2C%2Fadmin%2Fa%2Fcrear', { method: 'GET' }] }]);
  prepararRed({ data: {} });
  assert.deepEqual(await acciones.obtenerMetodosAccionesVista([]), []);
  const error = new Error('sin permiso');
  prepararRed(null, error);
  await assert.rejects(acciones.obtenerMetodosAccionesVista([]), error);
});
