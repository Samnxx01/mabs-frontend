// Regresión del store de caché de compras: una invalidación sobre una entrada que ya estaba obsoleta debe
// seguir avisando al hook (contador `invalidaciones`); antes la pantalla de devolución quedaba con botones viejos.
// EN: Regression: invalidating an already-stale entry must still bump the counter so consumers refetch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/stores/comprasCacheStore.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
const require = (ruta) => {
  if (ruta.endsWith('cachesSesion')) return { registrarCacheSesion: () => undefined };
  throw new Error(`import inesperado: ${ruta}`);
};
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports, require, AbortController, Date, Promise, Map, Set, Object, JSON });
const { comprasCacheStore: store } = modulo.exports;

test('invalidar una entrada ya obsoleta igual sube el contador (el hook reconsulta)', async () => {
  const clave = 'devoluciones-compra:detail:x';
  let liberar;
  const enVuelo = store.cargar(clave, () => new Promise((r) => { liberar = r; }));
  store.invalidar(clave); // invalidación durante el vuelo (p. ej. evento socket)
  liberar({ estado: 'BORRADOR' });
  await enVuelo;
  const tras = store.leer(clave);
  assert.equal(tras.obsoleta, true, 'el resultado invalidado en vuelo queda obsoleto');
  const antes = tras.invalidaciones;
  store.invalidar(clave); // la acción ENVIAR terminó: obsoleta ya era true
  assert.equal(store.leer(clave).obsoleta, true);
  assert.equal(store.leer(clave).invalidaciones, antes + 1, 'sin este cambio el hook no volvía a pedir el detalle');
  const fresco = await store.cargar(clave, async () => ({ estado: 'PENDIENTE_APROBACION' }));
  assert.equal(fresco.estado, 'PENDIENTE_APROBACION');
  assert.equal(store.leer(clave).obsoleta, false);
});

test('el hook depende del contador de invalidaciones', () => {
  const hook = fs.readFileSync(new URL('../src/app/hooks/compras/useConsultaCache.ts', import.meta.url), 'utf8');
  assert.match(hook, /\[clave, activo, entrada\.obsoleta, entrada\.invalidaciones, ttlMs\]/);
});
