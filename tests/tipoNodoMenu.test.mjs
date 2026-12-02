import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/app/utils/tipoNodoMenu.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { resolverTipoNodoMenu } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('con el catálogo real (codigo "MABS" en todos) usa el nombre', () => {
  assert.equal(resolverTipoNodoMenu({ codigo: 'MABS', nombre: 'SUITE', order: 1 }, 'MABS'), 'SUITE');
  assert.equal(resolverTipoNodoMenu({ codigo: 'MABS', nombre: 'MODULO', order: 2 }, 'MABS'), 'MODULO');
  assert.equal(resolverTipoNodoMenu({ codigo: 'MABS', nombre: 'FORMULARIO', order: 3 }, 'MABS'), 'FORMULARIO');
  assert.equal(resolverTipoNodoMenu({ codigo: 'MABS', nombre: 'SUBFORMULARIO', order: 4 }, 'MABS'), 'SUBFORMULARIO');
});

test('acepta nombre en minúsculas o con tildes', () => {
  assert.equal(resolverTipoNodoMenu({ codigo: 'MABS', nombre: 'Módulo' }), 'MODULO');
  assert.equal(resolverTipoNodoMenu({ nombre: 'subformulario' }), 'SUBFORMULARIO');
});

test('si el nombre no sirve, prueba el código, el texto de la ruta y por último el orden', () => {
  assert.equal(resolverTipoNodoMenu({ codigo: 'FORMULARIO', nombre: 'Otro' }), 'FORMULARIO');
  assert.equal(resolverTipoNodoMenu(null, 'subformulario'), 'SUBFORMULARIO');
  assert.equal(resolverTipoNodoMenu({ codigo: 'MABS', nombre: 'X', order: 3 }, 'MABS'), 'FORMULARIO');
  assert.equal(resolverTipoNodoMenu({ codigo: 'MABS', nombre: 'X', order: 4 }, 'MABS'), 'SUBFORMULARIO');
});

test('sin datos devuelve lo que haya sin inventar un tipo', () => {
  assert.equal(resolverTipoNodoMenu(null, 'MABS'), 'MABS');
  assert.equal(resolverTipoNodoMenu(undefined, undefined), '');
  assert.equal(resolverTipoNodoMenu('69c46225668ebf1db404647c', 'MABS'), 'MABS');
});
