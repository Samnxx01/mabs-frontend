// Reglas de presentación de la anulación de facturas de venta (puras).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/carrito/anulacionFactura.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { estadoAnulacion, validarMotivoAnulacion } = modulo.exports;

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));
test('visible solo con factura confirmada', () => {
  assert.equal(estadoAnulacion({ invoiceId: 'i', invoiceEstado: 'CONFIRMADO' }).visible, true);
  assert.equal(estadoAnulacion({ invoiceId: 'i', invoiceEstado: 'CANCELADO' }).visible, false);
  assert.equal(estadoAnulacion({ invoiceId: '', invoiceEstado: 'CONFIRMADO' }).visible, false);
});
test('transmitida → requiere nota crédito; fallida/rechazada → se anula', () => {
  for (const e of ['SENT', 'ACCEPTED', 'PENDING']) {
    const r = estadoAnulacion({ invoiceId: 'i', invoiceEstado: 'CONFIRMADO', facturaElectronica: { estadoTransmision: e } });
    assert.equal(r.requiereNotaCredito, true); assert.match(r.aviso, /nota crédito/);
  }
  for (const e of ['FAILED', 'REJECTED', 'NOT_REQUESTED', undefined]) {
    assert.equal(estadoAnulacion({ invoiceId: 'i', invoiceEstado: 'CONFIRMADO', facturaElectronica: { estadoTransmision: e } }).requiereNotaCredito, false);
  }
});
test('motivo de 5 a 300 caracteres', () => {
  assert.match(validarMotivoAnulacion('no'), /mínimo/);
  assert.match(validarMotivoAnulacion('x'.repeat(301)), /300/);
  assert.equal(validarMotivoAnulacion('Cliente desistió'), null);
});
test('etiqueta «Anulada por …» solo con factura CANCELADO y datos de anulación', () => {
  const { etiquetaAnulada } = modulo.exports;
  assert.deepEqual({ ...etiquetaAnulada({ invoiceEstado: 'CANCELADO', anulacion: { anuladoPorNombre: 'Ana Ruiz', motivo: 'cliente desistió' } }) }, { texto: 'Anulada por Ana Ruiz', titulo: 'Motivo: cliente desistió' });
  assert.equal(etiquetaAnulada({ invoiceEstado: 'CONFIRMADO', anulacion: null }), null);
  assert.equal(etiquetaAnulada({ invoiceEstado: 'CANCELADO', anulacion: null }), null);
  assert.match(etiquetaAnulada({ invoiceEstado: 'CANCELADO', anulacion: {} }).texto, /sin nombre/);
});
