// Catálogo puro de ayuda DIAN: extracción de reglas, ayuda por código/estado y respuestas crudas.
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
const a = cargar('../src/app/utils/ayudaDian.ts');
// Los valores creados dentro de vm son de otro contexto: se comparan serializados.
const plano = (v) => JSON.parse(JSON.stringify(v));

const RESPUESTA = [{ StatusCode: '00', ErrorMessage: { string: [
  'Regla: FAJ44b, Notificación: Nit o Documento de Identificación informado No corresponde al registrado en el RUT.',
  'Regla: FAJ73, Notificación: Estructura código no valida',
  'Regla: FAK26, Notificación: Responsabilidad informada para receptor no válido según lista',
] } }];

test('extrae reglas con su efecto desde la respuesta cruda', () => {
  const reglas = a.extraerReglasDian(a.reglasDeRaw(RESPUESTA));
  assert.deepEqual(plano(reglas.map((r) => [r.codigo, r.efecto])), [['FAJ44b', 'Notificación'], ['FAJ73', 'Notificación'], ['FAK26', 'Notificación']]);
});

test('extrae reglas de un mensaje unido con punto y coma (rechazos)', () => {
  const reglas = a.extraerReglasDian('Validación contiene errores. Regla: FAD09a, Rechazo: Fecha anterior; Regla: FAS01b, Rechazo: Tributo IVA');
  assert.deepEqual(plano(reglas.map((r) => [r.codigo, r.efecto, r.mensaje])), [['FAD09a', 'Rechazo', 'Fecha anterior'], ['FAS01b', 'Rechazo', 'Tributo IVA']]);
});

test('ayuda por regla conocida, por familia y por estado/código', () => {
  assert.match(a.ayudaReglaDian('FAJ73').comoCorregir, /codigopostal/);
  assert.match(a.ayudaReglaDian('FAK99', 'x').titulo, /cliente/);
  assert.equal(a.ayudaEstadoDian('accepted').titulo, 'Aceptada por la DIAN');
  assert.equal(a.ayudaCodigoRespuestaDian('98').titulo.startsWith('98'), true);
  assert.equal(a.codigoRespuestaDeRaw(RESPUESTA), '00');
});

test('entradas no válidas no rompen ni inventan reglas', () => {
  assert.deepEqual(plano(a.extraerReglasDian(null)), []);
  assert.deepEqual(plano(a.extraerReglasDian([{ $ne: 1 }])), []);
  assert.equal(a.reglasDeRaw({ ErrorMessage: { string: { $gt: '' } } }), null);
  assert.equal(a.codigoRespuestaDeRaw([{ StatusCode: { $ne: 1 } }]), null);
});
