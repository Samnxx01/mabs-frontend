// Llaves de caché sin colisiones y vaciado de cachés al cambiar de sesión. La red está simulada: nada sale del proceso.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { build } from 'esbuild';

const src = path.join(process.cwd(), 'src');

async function cargar() {
  const salida = await build({
    stdin: {
      contents: `
        export * from '@/app/services/sesion/cachesSesion';
        export * from '@/app/services/gobernanza/support/gobernanzaApiCache';
        export { comprasCacheStore } from '@/app/stores/comprasCacheStore';
      `,
      resolveDir: src,
      loader: 'ts',
    },
    bundle: true, write: false, format: 'esm', platform: 'node', alias: { '@': src }, logLevel: 'silent',
  });
  return import(`data:text/javascript;base64,${Buffer.from(salida.outputFiles[0].text).toString('base64')}`);
}

const m = await cargar();

test('llave de gobernanza: un valor con & o = no suplanta otro campo', () => {
  const a = m.gobernanzaApiCacheKey({ menuPath: 'a&operativo=true&section=b', operativo: true, section: 'c' });
  const b = m.gobernanzaApiCacheKey({ menuPath: 'a', operativo: true, section: 'b&operativo=true&section=c' });
  assert.notEqual(a, b);
});

test('cambio de sesión: las cachés registradas se vacían', async () => {
  let llamadas = 0;
  const leer = () => m.fetchGobernanzaCached('k', async () => ++llamadas);
  assert.equal(await leer(), 1);
  assert.equal(await leer(), 1);
  await m.comprasCacheStore.cargar('devoluciones-compra:list:{}', async () => ['de-a']);
  m.limpiarCachesSesion();
  assert.equal(await leer(), 2);
  assert.equal(m.comprasCacheStore.leer('devoluciones-compra:list:{}').data, undefined);
});

test('cambio de sesión: una respuesta en vuelo de la sesión anterior no repuebla el store de compras', async () => {
  let resolver;
  const vuelo = m.comprasCacheStore.cargar('notas-compra:list:{}', () => new Promise((r) => { resolver = r; }));
  m.limpiarCachesSesion();
  resolver(['de-a']);
  await vuelo;
  assert.equal(m.comprasCacheStore.leer('notas-compra:list:{}').data, undefined);
});
