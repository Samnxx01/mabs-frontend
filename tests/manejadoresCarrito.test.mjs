// Fija el comportamiento de los manejadores de la página del carrito, ya fuera del componente.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const js = ts.transpileModule(readFileSync('src/app/hooks/carrito/useManejadoresCarrito.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');

function montar({ confirma = true, falla = false } = {}) {
  const estados = []; let cursor = 0; const traza = [];
  const accion = (nombre) => async (...args) => { traza.push([nombre, ...args]); if (falla) throw new Error('boom'); };
  const contexto = vm.createContext({
    useState: (inicial) => { const i = cursor++; if (!(i in estados)) estados[i] = inicial; return [estados[i], (v) => { estados[i] = v; }]; },
    toast: { success: (m) => traza.push(['ok', m]), error: (m) => traza.push(['error', m]), info: (m) => traza.push(['info', m]) },
    Swal: async () => ({ isConfirmed: confirma }), themeColor: (x) => x,
  });
  vm.runInContext(`${js}\nglobalThis.h = useManejadoresCarrito;`, contexto);
  const acciones = Object.fromEntries(['removeFromCart', 'updateVariantQuantity', 'addColorVariant', 'aplicarDescuento', 'removerDescuento'].map((n) => [n, accion(n)]));
  return { traza, render: () => { cursor = 0; return contexto.h(acciones); } };
}
const linea = { id: 1, backendItemId: 'b1', name: 'Camisa', color: { pantone: 'P1' } };

test('cantidad: actualiza o elimina el tono y avisa', async () => {
  const m = montar();
  await m.render().handleVariantQuantityChange(linea, { pantone: 'P1' }, 2);
  await m.render().handleVariantQuantityChange(linea, { pantone: 'P1' }, 0);
  assert.deepEqual(m.traza.filter((x) => x[0] === 'ok').map((x) => x[1]), ['Cantidad actualizada', 'Tono eliminado del carrito']);
  assert.equal(m.render().pendingVariant, null);
});

test('eliminar grupo: solo con confirmación, línea por línea', async () => {
  const no = montar({ confirma: false });
  await no.render().handleRemoveGroup('p', [linea]);
  assert.deepEqual(no.traza, []);
  const si = montar();
  await si.render().handleRemoveGroup('p', [linea, { ...linea, id: 2, backendItemId: 'b2' }]);
  assert.deepEqual(si.traza.map((x) => x[0]), ['removeFromCart', 'removeFromCart', 'ok']);
});

test('cupón: vacío no llama; aplicado limpia el campo; el error se informa', async () => {
  const m = montar();
  await m.render().handleAplicarCodigo();
  assert.deepEqual(m.traza, []);
  m.render().setCodigoInput('  ABC ');
  await m.render().handleAplicarCodigo();
  assert.deepEqual(m.traza[0], ['aplicarDescuento', 'ABC']);
  assert.equal(m.render().codigoInput, '');
  const mal = montar({ falla: true });
  await mal.render().handleRemoverCodigo();
  assert.deepEqual(mal.traza.at(-1), ['error', 'Error removiendo descuento']);
});
