import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Servicios reales con reloj controlado y HTTP simulado: sin navegador ni red.
function preparar(archivo, actor = 'UNKNOWN') {
  let tiempo = 0;
  const solicitudes = [];
  const api = { apiFetch: () => new Promise(resolve => solicitudes.push(resolve)), resolveSeguridadRutasFetchOptions: () => ({}) };
  const modulos = {
    '../api': api,
    '@/app/services/sesionService': { getAuthToken: () => 'sesion' },
    './contextoActorRutas': { resolveAdminActorTipoFromToken: () => actor, resolveEffectiveAdminActorTipo: () => actor, resolveSidebarSourceCollection: () => null },
    './arbolAdmin': { buildAllowedRouteLookup: () => ({ ids: new Set(), paths: new Set() }), mapTreeNodes: rows => rows, filterRootsByActorTipo: rows => rows },
  };
  const codigo = ts.transpileModule(readFileSync(new URL(`../src/app/services/rutas/${archivo}.ts`, import.meta.url), 'utf8')
    .replaceAll('import.meta.env', '({})'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(codigo, { exports, console, Date: { now: () => tiempo }, require: nombre => modulos[nombre] || (
    nombre === './catalogoSeguridad' ? { fetchAllSecurityRoutes: async () => ({ data: [] }) } : {}) });
  return { exports, solicitudes, avanzar: ms => { tiempo += ms; } };
}

test('bypass: comparte consultas concurrentes y descarta la caché de una sesión invalidada', async () => {
  const e = preparar('herenciaAdmin', 'SUPERADMIN');
  const consultar = () => e.exports.fetchSaPuedeBypassHerencia();
  const primera = consultar();
  const segunda = consultar();
  assert.equal(e.solicitudes.length, 1);
  e.exports.reiniciarCacheBypassHerencia();
  const nueva = consultar();
  e.solicitudes[0]({ data: { saPuedeBypassHerencia: true } });
  await Promise.all([primera, segunda]);
  const compartida = consultar();
  assert.equal(e.solicitudes.length, 2);
  e.solicitudes[1]({ data: { saPuedeBypassHerencia: false } });
  assert.equal(await nueva, false);
  assert.equal(await compartida, false);
  assert.equal(await consultar(), false);
  e.avanzar(60001);
  const expirada = consultar();
  assert.equal(e.solicitudes.length, 3);
  e.solicitudes[2]({ data: { saPuedeBypassHerencia: true } });
  assert.equal(await expirada, true);
});

for (const [archivo, metodo, limpiar] of [
  ['sidebarAdmin', 'getAdminSidebarTreeWithContext', 'reiniciarCacheSidebar'],
  ['catalogoSeguridad', 'fetchAllSecurityRoutes', 'reiniciarCacheCatalogoSeguridad'],
]) {
  test(`${archivo}: una consulta de más de 30s sigue compartida y el TTL empieza al resolver`, async () => {
    const e = preparar(archivo), consultar = () => e.exports[metodo](true);
    const primera = consultar();
    e.avanzar(45000);
    const segunda = consultar();
    assert.equal(e.solicitudes.length, 1);
    e.solicitudes[0]({ success: true, data: [{ estadoRuta: true }] });
    await Promise.all([primera, segunda]);
    e.avanzar(29000);
    await consultar();
    assert.equal(e.solicitudes.length, 1);
    e.avanzar(1001);
    const nueva = consultar();
    assert.equal(e.solicitudes.length, 2);
    e.solicitudes[1]({ success: true, data: [] });
    await nueva;
  });

  test(`${archivo}: invalidar durante una carga permite datos nuevos sin restaurar la entrada antigua`, async () => {
    const e = preparar(archivo), consultar = () => e.exports[metodo](true);
    const antigua = consultar();
    e.exports[limpiar]();
    const actual = consultar();
    e.solicitudes[0]({ success: true, data: [] });
    await antigua;
    e.avanzar(45000);
    const compartida = consultar();
    assert.equal(e.solicitudes.length, 2);
    e.solicitudes[1]({ success: true, data: [] });
    await Promise.all([actual, compartida]);
  });
}
