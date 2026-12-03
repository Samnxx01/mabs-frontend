// Fija las reglas sacadas de la página del carrito; cada `orig*` es la expresión LITERAL que estaba en Carrito.tsx.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const c = await cargarServicio('src/app/services/carrito/resumenCarrito.ts');

let semilla = 20261202;
const azar = (n) => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return Math.floor((semilla / 2147483648) * n); };
const elegir = (l) => l[azar(l.length)];
const NUM = [undefined, null, 0, 1, 5, -3, 15000, 100000, 100000.01, NaN, Infinity, '7', 'texto', ''];

test('máximo por línea, totales visibles, disponibilidad y alerta equivalen al original', () => {
  for (let i = 0; i < 5000; i++) {
    const line = {};
    if (azar(3)) line.stock = elegir(NUM);
    if (azar(3)) line.purchaseLimit = elegir(NUM);
    const origMax = line.stock != null && line.purchaseLimit != null
      ? Math.min(line.stock, line.purchaseLimit)
      : line.purchaseLimit ?? line.stock ?? null;
    assert.ok(Object.is(c.maximoCantidadLinea(line), origMax));

    const resumen = { subtotal: elegir(NUM), total: elegir(NUM), tax: elegir(NUM) };
    const totalBackend = elegir(NUM);
    const totalImpuestos = elegir(NUM);
    const v = c.montosVisiblesCarrito(resumen, totalBackend, totalImpuestos);
    assert.ok(Object.is(v.subtotal, resumen.subtotal));
    assert.ok(Object.is(v.totalFinal, totalBackend > 0 ? totalBackend : resumen.total));
    assert.ok(Object.is(v.impuestos, totalBackend > 0 ? totalImpuestos : resumen.tax));

    const sku = [undefined, null, 'A', 'B', ''];
    const lines = Array.from({ length: azar(4) }, () => ({ available: elegir([true, false, undefined, 0, 1]), sku: elegir(sku) }));
    const alertas = Array.from({ length: azar(4) }, (_, n) => ({ sku: elegir(sku), mensaje: String(n) }));
    assert.equal(c.hayLineaSinDisponibilidad(lines), lines.some((l) => !l.available));
    assert.equal(c.alertaDeLineas(alertas, lines), alertas.find((a) => lines.some((l) => a.sku === l.sku)));
  }
});

test('el envío del resumen local sigue siendo 15.000 y gratis por encima de 100.000', () => {
  assert.equal(c.calcularResumenCarrito([{ price: 100000, quantity: 1 }], 0, 0).total, 115000);
  assert.equal(c.calcularResumenCarrito([{ price: 100001, quantity: 1 }], 0, 0).total, 100001);
});
