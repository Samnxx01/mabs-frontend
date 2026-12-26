// Mapeo puro del recibo de efectivo (modal del cambio) desde la respuesta de la venta manual.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/carrito/reciboEfectivo.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { mapearReciboEfectivo } = modulo.exports;

test('sin imports (puro)', () => assert.doesNotMatch(fuente, /^import /m));

test('usa el recibo del servidor', () => {
  const r = mapearReciboEfectivo({ pagoYaRecibido: true, facturaId: 'F-1', pagoEfectivo: { token: 'EF-AAAAAA-BBBBBB-CCCCCC-DDDDDD-EEEEEE', total: 2100, efectivoRecibido: 5000, devolucion: 2900, facturaId: 'F-1', aviso: null } }, 0);
  assert.equal(JSON.stringify(r), JSON.stringify({ facturaId: 'F-1', total: 2100, efectivoRecibido: 5000, devolucion: 2900, token: 'EF-AAAAAA-BBBBBB-CCCCCC-DDDDDD-EEEEEE', aviso: '' }));
});

test('respaldo con campos planos y nulo si no es pagada', () => {
  const r = mapearReciboEfectivo({ pagoYaRecibido: true, desglose: { total: 1000 }, efectivoRecibido: 2000, devolucion: 1000 }, 0);
  assert.equal(r.devolucion, 1000); assert.equal(r.token, '');
  assert.equal(mapearReciboEfectivo({ pagoYaRecibido: false }), null);
});
