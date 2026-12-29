// Reglas puras de la pantalla «POS electrónico»: carrito, validación previa, solicitud con la lista exacta de campos y clave UUID.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const fuente = fs.readFileSync(new URL('../src/app/utils/documentoPos.ts', import.meta.url), 'utf8');
const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modulo = { exports: {} };
vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
const {
  agregarAlCarritoPos, erroresCarritoPos, solicitudDocumentoPos, subtotalCarritoPos, recibidoPagosPos, claveUuidPos, completarEfectivoPos, etiquetaEstadoPos,
} = modulo.exports;
const plano = (v) => JSON.parse(JSON.stringify(v));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test('sin imports', () => assert.doesNotMatch(fuente, /^import /m));

test('carrito: suma unidades del mismo SKU y calcula el subtotal', () => {
  let c = agregarAlCarritoPos([], { sku: 'A', nombre: 'Café', precio: 5000, stockDisponible: 3 });
  c = agregarAlCarritoPos(c, { sku: 'A', nombre: 'Café', precio: 5000, stockDisponible: 3 });
  c = agregarAlCarritoPos(c, { sku: 'B', nombre: 'Pan', precio: 1500.5, stockDisponible: 1 });
  assert.deepEqual(plano(c.map((l) => [l.sku, l.cantidad])), [['A', 2], ['B', 1]]);
  assert.equal(subtotalCarritoPos(c), 11500.5);
});

test('validación previa: productos y al menos un pago con valor', () => {
  assert.equal(erroresCarritoPos([], [{ medio: 'EFECTIVO', valor: 0 }]).length, 2);
  assert.deepEqual(plano(erroresCarritoPos([{ sku: 'A', nombre: 'Café', cantidad: 1, precioUnitario: 1, stockDisponible: 1 }], [{ medio: 'EFECTIVO', valor: 1 }])), []);
});

test('solicitud: solo campos permitidos, pagos con valor y cliente opcional', () => {
  const s = solicitudDocumentoPos({
    turnoId: 't'.repeat(24), clave: 'k', terceroId: null,
    lineas: [{ sku: 'A', nombre: 'Café', cantidad: 2, precioUnitario: 5000, stockDisponible: 3 }],
    pagos: [{ medio: 'EFECTIVO', valor: 20000, referencia: '  ' }, { medio: 'TARJETA', valor: 0 }],
  });
  assert.deepEqual(plano(s), { claveIdempotencia: 'k', turnoId: 't'.repeat(24), items: [{ sku: 'A', cantidad: 2, precioUnitario: 5000 }], pagos: [{ medio: 'EFECTIVO', valor: 20000 }] });
  assert.equal(solicitudDocumentoPos({ turnoId: 'x', clave: 'k', terceroId: 'c', lineas: [], pagos: [] }).terceroId, 'c');
  assert.equal(recibidoPagosPos([{ valor: 10 }, { valor: -3 }, { valor: 2.5 }]), 12.5);
});

test('clave: UUID tal cual o formateada desde 32 hexadecimales', () => {
  assert.equal(claveUuidPos('3F2B8C1A-0000-4000-8000-000000000011'), '3f2b8c1a-0000-4000-8000-000000000011');
  assert.match(claveUuidPos('0123456789abcdef0123456789abcdef'), UUID);
});

test('completar en efectivo y etiquetas de estado', () => {
  assert.deepEqual(plano(completarEfectivoPos([{ medio: 'TARJETA', valor: 10 }, { medio: 'EFECTIVO', valor: 5 }], 900)), [{ medio: 'TARJETA', valor: 10 }, { medio: 'EFECTIVO', valor: 905 }]);
  assert.deepEqual(plano(completarEfectivoPos([{ medio: 'TARJETA', valor: 10 }], 2)), [{ medio: 'TARJETA', valor: 10 }, { medio: 'EFECTIVO', valor: 2 }]);
  assert.equal(etiquetaEstadoPos('ACEPTADO'), 'Aceptado por la DIAN');
});
