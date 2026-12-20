import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const exportado = {};
vm.runInNewContext(
  ts.transpileModule(readFileSync('src/app/services/gobernanza/formulario/dominiosRegla.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText,
  { exports: exportado },
);
const { separarIdsDominios, valorDominiosDeRegla, alternarIdDominio, filasSelectorDominios } = exportado;
const plano = (valor) => JSON.parse(JSON.stringify(valor));

test('el valor del campo se separa sin vacíos ni repetidos', () => {
  assert.deepEqual(plano(separarIdsDominios(' a ,b,,a ')), ['a', 'b']);
  assert.deepEqual(plano(separarIdsDominios(undefined)), []);
});

test('la precarga toma los dominios guardados, sea id u objeto; sin relación queda vacío', () => {
  assert.equal(valorDominiosDeRegla({ apisDominios: ['a', { _id: 'b' }] }), 'a,b');
  assert.equal(valorDominiosDeRegla({ dominioTenatGlobales: 'http://localhost/' }), '');
  assert.equal(valorDominiosDeRegla(undefined), '');
});

test('marcar y desmarcar conserva los demás dominios', () => {
  assert.equal(alternarIdDominio('a', 'b', true), 'a,b');
  assert.equal(alternarIdDominio('a,b', 'a', false), 'b');
});

test('un dominio ya relacionado que no está en la lista se muestra y se puede quitar', () => {
  const lista = [{ id: 'a', etiqueta: 'Web', dominio: '••••', activo: true, delTenant: true }];
  const filas = plano(filasSelectorDominios(lista, 'z'));
  assert.deepEqual(filas.map((f) => [f.id, f.marcado, f.delTenant]), [['a', false, true], ['z', true, false]]);
});
