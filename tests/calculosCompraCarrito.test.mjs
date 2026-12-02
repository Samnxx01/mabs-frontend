// Fija las cifras de los cálculos extraídos de los modales de compra y del carrito.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const cargar = (archivos, exportar) => {
  const codigo = archivos.map((f) => readFileSync(f, 'utf8').replace(/^import .*$/gm, '')).join('\n');
  const js = ts.transpileModule(codigo, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText
    .replace(/^export (const|function) /gm, '$1 ').replace(/^export \{[^}]*\};?$/gm, '');
  const contexto = vm.createContext({});
  vm.runInContext(`${js}\nglobalThis.api = { ${exportar} };`, contexto);
  return contexto.api;
};
const plano = (x) => JSON.parse(JSON.stringify(x));

const orden = cargar(['src/app/services/inventario/ordenCompraLineaCalculo.ts', 'src/app/services/inventario/desgloseCompra.ts'],
  'desgloseLinea, resumenOrden, desgloseRecepcionItem, resumenRecepcion, totalRecepcion');
const carrito = cargar(['src/app/services/carrito/totalesCarrito.ts'], 'totalGrupoCarrito, itemsConDescuento');

const linea = { sku: 'A', cantidadOrdenada: 10, costoUnitario: 1000, descuentoPorcentaje: 10, impuestoPorcentaje: 19 };

test('línea de orden: descuento, base, IVA y total', () => {
  const d = orden.desgloseLinea(linea);
  assert.deepEqual([d.subtotalBruto, d.descuento, d.baseImpuesto, d.impuesto, d.totalLinea], [10000, 1000, 9000, 1710, 10710]);
  assert.deepEqual(plano(orden.resumenOrden([linea, linea])), { subtotal: 20000, descuento: 2000, base: 18000, iva: 3420, total: 21420 });
});

test('lo persistido en la línea manda sobre lo calculado', () => {
  const d = orden.desgloseLinea({ ...linea, baseImpuestoAlGuardar: 8000, impuestos: 500 });
  assert.deepEqual([d.baseImpuesto, d.impuesto, d.totalLinea], [8000, 500, 9500]);
});

test('comprobante: reparte en proporción a lo recibido y respeta el subtotal sin orden', () => {
  const d = orden.desgloseRecepcionItem({ sku: 'a', cantidadRecibida: 5, costoUnitario: 1000 }, [linea]);
  assert.deepEqual([d.subtotalBruto, d.descuento, d.baseGravable, d.iva], [5000, 500, 4500, 855]);
  const sinOrden = orden.desgloseRecepcionItem({ sku: 'Z', cantidadRecibida: 2, costoUnitario: 300 }, [linea]);
  assert.equal(sinOrden.iva, 0);
  assert.equal(sinOrden.baseGravable, sinOrden.total);
  assert.equal(orden.totalRecepcion([], [linea]), 0);
});

test('carrito: manda el total con impuestos y solo se listan los descuentos reales', () => {
  assert.equal(carrito.totalGrupoCarrito([{ totalConImpuestos: 119, price: 100, quantity: 1 }, { price: 50, quantity: 2 }]), 219);
  const r = carrito.itemsConDescuento([{ grossSubtotal: 100, netSubtotal: 90 }, { grossSubtotal: 50, netSubtotal: 50 }, {}]);
  assert.equal(r.length, 1);
  assert.equal(r[0].descuento, 10);
});
