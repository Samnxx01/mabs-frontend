// Reglas puras del formulario de documento soporte: validación previa, subtotal y solicitud con la lista exacta de campos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/documentoSoporte.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const { erroresSoporte, solicitudSoporte, subtotalSoporte, lineaSoporteVacia, etiquetaEstadoSoporte, nombreTributo } = modulo.exports;
const plano = (v) => JSON.parse(JSON.stringify(v));
const HOY = '2026-12-29';
const linea = (cambios = {}) => ({ ...lineaSoporteVacia('u1', HOY), descripcion: 'Arroz', valorUnitario: '1000', ...cambios });
const borrador = (cambios = {}) => ({
  vendedor: { id: 'a'.repeat(24) }, procedencia: 'RESIDENTE', lineas: [linea()], formaPago: 'CONTADO', fechaVencimiento: '',
  metodoPagoId: 'b'.repeat(24), observaciones: '', ...cambios,
});

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));
test('borrador válido no tiene errores', () => assert.deepEqual(plano(erroresSoporte(borrador(), HOY)), []));
test('exige vendedor, medio de pago y líneas', () => {
  const e = erroresSoporte(borrador({ vendedor: null, metodoPagoId: '', lineas: [] }), HOY);
  assert.equal(e.length, 3);
});
test('fecha de compra futura, ReteIVA sin IVA y ReteRenta fuera de rango', () => {
  const e = erroresSoporte(borrador({ lineas: [linea({ fechaCompra: '2027-01-01', tarifaReteIva: '15', tarifaReteRenta: '21' })] }), HOY);
  assert.ok(e.some((m) => m.includes('futura')));
  assert.ok(e.some((m) => m.includes('sin IVA')));
  assert.ok(e.some((m) => m.includes('ReteRenta')));
});
test('tarifa de IVA no admitida', () => {
  assert.ok(erroresSoporte(borrador({ lineas: [linea({ tarifaIva: '8' })] }), HOY).some((m) => m.includes('IVA debe')));
});
test('crédito exige vencimiento no anterior a hoy', () => {
  assert.ok(erroresSoporte(borrador({ formaPago: 'CREDITO' }), HOY).some((m) => m.includes('vencimiento')));
  assert.ok(erroresSoporte(borrador({ formaPago: 'CREDITO', fechaVencimiento: '2026-12-01' }), HOY).some((m) => m.includes('anterior')));
});
test('solicitud: solo los campos del contrato y números', () => {
  const s = solicitudSoporte(borrador({ lineas: [linea({ uid: 'x', cantidad: '2', tarifaIva: '19', tarifaReteIva: '15', tarifaReteRenta: '2.5', descripcion: ' Arroz ' })] }), 'k');
  assert.deepEqual(Object.keys(s).sort(), ['claveIdempotencia', 'fechaVencimiento', 'formaPago', 'lineas', 'metodoPagoId', 'observaciones', 'procedencia', 'terceroId']);
  assert.deepEqual(plano(s.lineas[0]), { descripcion: 'Arroz', cantidad: 2, valorUnitario: 1000, fechaCompra: HOY, formaGeneracion: '1', tarifaIva: 19, tarifaReteIva: 15, tarifaReteRenta: 2.5 });
  assert.equal(s.fechaVencimiento, null);
});
test('subtotal ignora líneas incompletas', () => {
  assert.equal(subtotalSoporte([linea({ cantidad: '2' }), linea({ valorUnitario: '' })]), 2000);
});
test('etiquetas', () => {
  assert.equal(etiquetaEstadoSoporte('ACEPTADO'), 'Aceptado por la DIAN');
  assert.equal(nombreTributo('06'), 'ReteRenta');
});
