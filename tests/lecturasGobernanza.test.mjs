import test from 'node:test';
import assert from 'node:assert/strict';
import { crearControlLecturas, consultarRamas } from '../src/app/application/gobernanza/lecturas.ts';

test('la respuesta anterior pierde vigencia incluso si se vuelve al mismo rol', () => {
  const control = crearControlLecturas();
  const anterior = control.iniciar();
  const guardado = control.actual();
  control.iniciar();
  const ultima = control.iniciar();
  assert.equal(anterior(), false);
  assert.equal(guardado(), false);
  assert.equal(ultima(), true);
  control.invalidar();
  assert.equal(ultima(), false);
});

test('consulta una vez cada rama, conserva el orden y limita la concurrencia', async () => {
  const ids = Array.from({ length: 13 }, (_, i) => String(i));
  let activas = 0, maximo = 0, llamadas = 0;
  const datos = await consultarRamas(ids, async id => {
    llamadas++;
    maximo = Math.max(maximo, ++activas);
    await new Promise(resolve => setTimeout(resolve, Number(id) % 3));
    activas--;
    return id;
  }, () => true);
  assert.deepEqual(datos, ids);
  assert.equal(maximo, 4);
  assert.equal(llamadas, ids.length);
});

test('un cambio de selección impide lanzar las ramas pendientes', async () => {
  const control = crearControlLecturas();
  let llamadas = 0;
  const lectura = consultarRamas(Array(20).fill('a'), async () => ++llamadas, control.iniciar());
  control.invalidar();
  assert.deepEqual(await lectura, []);
  assert.equal(llamadas, 4);
});

test('un fallo detiene el lote y no publica una lista incompleta', async () => {
  let llamadas = 0;
  await assert.rejects(consultarRamas(Array(20).fill('a'), async () => {
    if (++llamadas === 1) throw new Error('fallo');
    return true;
  }, () => true), /fallo/);
  assert.equal(llamadas, 4);
});

import { crearCacheDeSesion, limpiarCachesGobernanza } from '../src/app/services/gobernanza/support/cacheSesion.ts';

test('un cambio de sesión vacía los catálogos, reglas y jerarquía almacenados', () => {
  const caches = Array.from({ length: 4 }, () => crearCacheDeSesion());
  for (const cache of caches) cache.set('base', ['anterior']);
  limpiarCachesGobernanza();
  for (const cache of caches) assert.equal(cache.size, 0);
});
