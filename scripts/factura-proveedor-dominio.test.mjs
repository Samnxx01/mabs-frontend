// Dominio puro de la factura de proveedor: opciones de referencia de la orden, prellenado y validación previa.
// Comprueba además que el módulo no importa HTTP ni React (se carga en un contexto vm sin `require`).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const RUTA = '../src/app/utils/compras/facturaProveedor.ts';
const fuente = fs.readFileSync(new URL(RUTA, import.meta.url), 'utf8');

function cargar() {
  const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const modulo = { exports: {} };
  vm.runInNewContext(codigo, { module: modulo, exports: modulo.exports });
  return modulo.exports;
}
const d = cargar();
const plano = (v) => JSON.parse(JSON.stringify(v));

const ORDEN = {
  clave: 'ORDEN_COMPRA:o1', id: 'o1', tipo: 'ORDEN_COMPRA', numero: 'OC-2026-0003', ordenCompraId: 'o1', numeroOrden: 'OC-2026-0003',
  proveedorNombre: 'ANI-K', nitProveedor: '901', detalle: '', totalTexto: '', total: 1500, fechaTexto: '', seleccionable: true, motivo: '',
  numeroRemision: 'MABSREM03', numeroFacturaElectronico: '', referenciaTipo: 'REMISION', origen: '', tienePdf: false,
};
const VACIO = { ordenCompraId: '', referenciaTipo: '', numeroFactura: '', fechaFactura: '2026-11-30', valorTotal: '', cufe: '' };

test('el dominio no importa servicios HTTP, React ni storage', () => {
  assert.doesNotMatch(fuente, /from\s+['"][^'"]*(services|react|api)['"/]/);
  assert.doesNotMatch(fuente, /\b(apiFetch|localStorage|sessionStorage|useState)\b/);
});

test('opciones de referencia: solo los números que la orden tiene', () => {
  assert.deepEqual(plano(d.opcionesReferenciaOrden(ORDEN)), [{ valor: 'REMISION', etiqueta: 'Remisión · MABSREM03' }]);
  assert.equal(d.opcionesReferenciaOrden({ ...ORDEN, numeroFacturaElectronico: 'FE-1' }).length, 2);
  assert.deepEqual(plano(d.opcionesReferenciaOrden(null)), []);
});

test('prellenado: referencia y total desde la orden; número solo si es factura electrónica', () => {
  const r = d.prellenarDesdeOrden(VACIO, ORDEN);
  assert.equal(r.ordenCompraId, 'o1');
  assert.equal(r.referenciaTipo, 'REMISION');
  assert.equal(r.numeroFactura, '');
  assert.equal(r.valorTotal, '1500');
  const fe = d.prellenarDesdeOrden(VACIO, { ...ORDEN, referenciaTipo: 'FACTURA_ELECTRONICA', numeroFacturaElectronico: 'FE-9' });
  assert.equal(fe.numeroFactura, 'FE-9');
  assert.equal(d.prellenarDesdeOrden({ ...VACIO, ordenCompraId: 'o1' }, null).ordenCompraId, '');
});

test('validación previa: campos obligatorios y PDF en modo PDF', () => {
  const ok = { ordenCompraId: 'o1', referenciaTipo: 'REMISION', numeroFactura: 'F-1', fechaFactura: '2026-11-30', valorTotal: '10', cufe: '' };
  assert.equal(d.validarFacturaProveedor(ok, 'MANUAL', null), '');
  assert.match(d.validarFacturaProveedor({ ...ok, ordenCompraId: '' }, 'MANUAL', null), /orden/);
  assert.match(d.validarFacturaProveedor({ ...ok, referenciaTipo: '' }, 'MANUAL', null), /remisión/);
  assert.match(d.validarFacturaProveedor({ ...ok, valorTotal: '0' }, 'MANUAL', null), /mayor que cero/);
  assert.match(d.validarFacturaProveedor(ok, 'PDF', null), /Anexe/);
  assert.match(d.validarFacturaProveedor(ok, 'PDF', { type: 'text/html', size: 1 }), /PDF/);
  assert.match(d.validarFacturaProveedor(ok, 'PDF', { type: 'application/pdf', size: 11 * 1024 * 1024 }), /10 MB/);
  assert.equal(d.validarFacturaProveedor(ok, 'PDF', { type: 'application/pdf', size: 100 }), '');
});

test('cada tipo de documento (orden, recepción, factura de proveedor y factura de venta) tiene etiqueta, grupo y color distintos', () => {
  const tipos = Object.values(d.TIPOS_DOCUMENTO_COMPRA);
  assert.equal(tipos.length, 4);
  assert.equal(new Set(tipos.map((t) => t.clase)).size, 4);
  assert.equal(new Set(tipos.map((t) => t.etiqueta)).size, 4);
});
