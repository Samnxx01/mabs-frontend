import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync('src/app/presentation/pages/admin/ParametrosGobernanza.tsx', 'utf8');
const ast = ts.createSourceFile('ParametrosGobernanza.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

function functionSource(name) {
  let result;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) result = node.initializer.getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(result, `No se encontro ${name}`);
  return result;
}

test('seleccionar el SA consulta reglas sin sincronizar ni escribir automaticamente', () => {
  const body = functionSource('cargarReglaSeleccionada');
  assert.match(body, /refreshReglasCatalogoPorSaActualizar/);
  assert.doesNotMatch(body, /apiFetch|method:\s*['"](?:PUT|POST|DELETE|PATCH)|toast\.|invalidarReglasCache/);
  assert.doesNotMatch(source, /_sincronizarDesdeSeleccion|reglasDiosAutoSyncRef/);
});

test('la verificacion delta es de lectura y no genera avisos de exito por cada carga', () => {
  const body = functionSource('loadDeltaForRule');
  assert.match(body, /method:\s*'GET'/);
  assert.doesNotMatch(body, /toast\.(success|info|warning)/);
  const errors = body.match(/toast\.error\([^;]+;/g) || [];
  assert.equal(errors.length, 2);
  errors.forEach((call) => assert.match(call, /toastId:\s*'verificacion-regla-sa'/));
});
