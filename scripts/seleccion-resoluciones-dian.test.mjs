// Selección pura de resoluciones consultadas en la DIAN (GetNumberingRange) antes de importarlas.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/compras/seleccionResolucionesDian.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { seleccionInicial, alternarRango, cambiarTipoRango, alternarTodos, armarSeleccion, textoResultadoImportacion } = modulo.exports;
const plano = (v) => JSON.parse(JSON.stringify(v));

const nueva = { id: '187|SETP|1|10', yaRegistrada: false };
const otra = { id: '188|FE|1|50', yaRegistrada: false };
const registrada = { id: '100|NC|1|5', yaRegistrada: true };
const rangos = [nueva, otra, registrada];

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));
test('nada marcado al inicio y las registradas no se pueden marcar', () => {
  let s = seleccionInicial(rangos);
  assert.deepEqual(plano(armarSeleccion(s, rangos)), []);
  s = alternarRango(s, registrada);
  assert.deepEqual(plano(armarSeleccion(s, rangos)), []);
  s = cambiarTipoRango(alternarRango(s, nueva), nueva.id, 'POS');
  assert.deepEqual(plano(armarSeleccion(s, rangos)), [{ id: nueva.id, tipoDocumento: 'POS' }]);
});
test('marcar todas solo toma las importables y un segundo clic desmarca', () => {
  const s = alternarTodos(seleccionInicial(rangos), rangos);
  assert.deepEqual(plano(armarSeleccion(s, rangos).map((x) => x.id)), [nueva.id, otra.id]);
  assert.deepEqual(plano(armarSeleccion(alternarTodos(s, rangos), rangos)), []);
});
test('texto del resultado con omitidas', () => {
  const t = textoResultadoImportacion({ importadas: 1, omitidas: [{ id: '188|FE|1|50', motivo: 'YA_REGISTRADA' }] });
  assert.match(t, /1 resolución importada/);
  assert.match(t, /inactivas/);
  assert.match(t, /188 FE omitida: ya estaba registrada/);
});
