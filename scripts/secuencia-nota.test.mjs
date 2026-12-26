// Reglas de presentación de la secuencia de notas crédito/débito (puras).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/compras/secuenciaNota.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { formatearNumeroNota, validarSecuencia, vistaPreviaSecuencia, cuerpoSecuencia } = modulo.exports;
const f = (prefijo, longitud = '6', continuarDesde = '') => ({ prefijo, longitud, continuarDesde });

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));
test('formato con ceros sin recortar', () => {
  assert.equal(formatearNumeroNota('NCC', 6, 8), 'NCC-000008');
  assert.equal(formatearNumeroNota('NC', 2, 1234), 'NC-1234');
});
test('válido sin errores; vista previa con el siguiente o con continuarDesde', () => {
  assert.deepEqual([...validarSecuencia(f('nc'), 7, 'NDC')], []);
  assert.equal(vistaPreviaSecuencia(f('nc', '4'), 7), 'NC-0008');
  assert.equal(vistaPreviaSecuencia(f('NC', '4', '50'), 7), 'NC-0050');
  assert.equal(vistaPreviaSecuencia(f('NC', '0'), 7), null);
});
test('errores: prefijo, prefijo repetido, ancho, número ya usado', () => {
  assert.match(validarSecuencia(f('N C'), 0, 'NDC')[0], /prefijo/);
  assert.match(validarSecuencia(f('ndc'), 0, 'NDC')[0], /distintos/);
  assert.match(validarSecuencia(f('NC', '13'), 0, 'NDC')[0], /ancho/);
  assert.match(validarSecuencia(f('NC', '6', '7'), 7, 'NDC')[0], /continúe desde 8/);
  assert.match(validarSecuencia(f('NC', '6', '-1'), 7, 'NDC')[0], /entero/);
});
test('cuerpo solo con los campos admitidos', () => {
  assert.deepEqual({ ...cuerpoSecuencia(f(' nc ', '5')) }, { prefijo: 'NC', longitud: 5 });
  assert.deepEqual({ ...cuerpoSecuencia(f('NC', '5', '20')) }, { prefijo: 'NC', longitud: 5, continuarDesde: 20 });
});
