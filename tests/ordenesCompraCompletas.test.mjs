// Los selectores de órdenes de compra reciben TODAS las órdenes (recorriendo páginas), sin truncar. Red simulada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

test('listarOrdenesCompraCompletas pide paginas hasta completar el total', async () => {
  const s = await cargarServicio('src/app/services/inventarioService.ts');
  const todas = Array.from({ length: 230 }, (_, i) => ({ _id: `o${i}` }));
  prepararRed(null);
  Object.defineProperty(globalThis, '__resp', {
    configurable: true,
    get() {
      const url = String(globalThis.__calls.at(-1).a[0]);
      const page = Number(new URL(url, 'http://x').searchParams.get('page'));
      return { ok: true, total: todas.length, data: todas.slice((page - 1) * 100, page * 100) };
    },
  });
  const resultado = await s.default.listarOrdenesCompraCompletas();
  assert.equal(resultado.length, 230);
  assert.equal(llamadasSerializadas().length, 3);
  delete globalThis.__resp;
});
