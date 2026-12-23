// Árbol de jerarquía entre usuarios: cada uno cuelga del principal del que depende.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function cargar(ruta) {
  const source = fs.readFileSync(new URL(ruta, import.meta.url), 'utf8');
  const codigo = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const modulo = { exports: {} };
  vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
  return modulo.exports;
}
const { ordenarUsuariosComoArbol } = cargar('../src/app/services/gobernanza/usuariosArbolPrincipal.ts');
const u = (iud, extra = {}) => ({ iud, ...extra });
// El módulo corre en otro contexto de vm: se copia a un arreglo propio para comparar.
const resumen = (filas) => Array.from(filas, (f) => `${f.profundidad}:${f.iud}`);

test('el miembro y el principal hijo cuelgan del principal raíz; los principales van primero', () => {
  const filas = [u('m1', { principalPadreId: 'p1' }), u('p2', { principalPadreId: 'p1', usuarioPrincipalRol: true }), u('p1', { usuarioPrincipalRol: true })];
  const arbol = ordenarUsuariosComoArbol(filas);
  assert.deepEqual(resumen(arbol), ['0:p1', '1:p2', '1:m1']);
  assert.equal(arbol[0].hijosDirectos, 2);
});

test('si el padre no está en la lista (otro nivel, filtro o sin alcance) la fila queda como raíz', () => {
  assert.deepEqual(resumen(ordenarUsuariosComoArbol([u('a', { principalPadreId: 'dios' }), u('b')])), ['0:a', '0:b']);
});

test('un ciclo de datos no cuelga la pantalla: sus filas salen como raíces', () => {
  const arbol = ordenarUsuariosComoArbol([u('a', { principalPadreId: 'b' }), u('b', { principalPadreId: 'a' }), u('c', { principalPadreId: 'a' })]);
  assert.equal(arbol.length, 3);
  assert.ok(arbol.every((f) => f.profundidad === 0));
});

test('nietos: la profundidad crece por nivel y se conserva el orden en profundidad', () => {
  const filas = [u('n', { principalPadreId: 'p2' }), u('p1', { usuarioPrincipalRol: true }), u('p2', { principalPadreId: 'p1', usuarioPrincipalRol: true })];
  assert.deepEqual(resumen(ordenarUsuariosComoArbol(filas)), ['0:p1', '1:p2', '2:n']);
});
