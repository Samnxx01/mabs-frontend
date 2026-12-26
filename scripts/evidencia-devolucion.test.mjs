// Validación previa del archivo de evidencia de devolución (pura).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/compras/evidenciaDevolucion.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { validarArchivoEvidencia, MAX_EVIDENCIA_BYTES } = modulo.exports;

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));
test('acepta PNG, JPG y PDF dentro del tamaño', () => {
  for (const [name, type] of [['a.png', 'image/png'], ['b.jpg', 'image/jpeg'], ['c.pdf', 'application/pdf'], ['d.PDF', '']]) {
    assert.equal(validarArchivoEvidencia({ name, type, size: 10 }), null);
  }
});
test('rechaza otros tipos, vacío, grande, sin archivo y el máximo', () => {
  assert.match(validarArchivoEvidencia({ name: 'x.exe', type: 'application/octet-stream', size: 10 }), /PNG/);
  assert.match(validarArchivoEvidencia({ name: 'a.png', type: 'image/png', size: 0 }), /vacío/);
  assert.match(validarArchivoEvidencia({ name: 'a.png', type: 'image/png', size: MAX_EVIDENCIA_BYTES + 1 }), /5 MB/);
  assert.match(validarArchivoEvidencia(null), /Elija/);
  assert.match(validarArchivoEvidencia({ name: 'a.png', type: 'image/png', size: 1 }, 5), /máximo/);
});
