// Fija las cifras de los cálculos de comisiones, carrito, caja e inventario que se sacaron de los componentes.
import test from 'node:test';
import assert from 'node:assert/strict';

import { cargarServicio as cargar } from './helpers/bundleServicio.mjs';
const plano = (x) => JSON.parse(JSON.stringify(x));

const niveles = await cargar('src/app/services/comisiones/nivelesPipelineB.ts');
const totales = await cargar('src/app/services/referidos/totalesComisiones.ts');
const cadena = await cargar('src/app/services/referidos/cadenaReferidos.ts');
const membresia = await cargar('src/app/services/membresia/referidosMembresia.ts');
const carrito = await cargar('src/app/services/carrito/resumenCarrito.ts');
const pos = await cargar('src/app/services/pos/cobroPos.ts');
const pedidos = await cargar('src/app/services/pedidos/pedidosCalculo.ts');
const documentos = await cargar('src/app/services/inventario/documentoSoporteNumeracion.ts');
const disponible = await cargar('src/app/services/inventario/disponibleVenta.ts');

test('niveles de comisión: descarta inválidos, ordena y calcula la siguiente generación', () => {
  const filas = [{ key: 'b', gen: '2', percent: '3' }, { key: 'x', gen: '0', percent: '9' }, { key: 'y', gen: '3', percent: 'abc' }, { key: 'a', gen: '1', percent: '' }];
  assert.deepEqual(plano(niveles.normalizeLevels(filas)), [{ gen: 1, percent: 0 }, { gen: 2, percent: 3 }]);
  assert.deepEqual(plano(niveles.nivelesVistaArbol(filas)).map((l) => l.gen), [2, 1]);
  assert.equal(niveles.siguienteGeneracion(filas), 4);
  assert.equal(niveles.siguienteGeneracion([]), 1);
  assert.deepEqual(plano(niveles.resumenPipelineB([{ levels: [1, 2] }, { levels: [1] }], 2, 3)), { totalProductos: 2, configurados: 3, pendientes: 0, nivelesActivos: 3 });
});

const vouchers = [{ montoGanado: 100, status: 'pendiente' }, null, { montoGanado: '50', status: 'pagado' }, { montoGanado: 'x', status: 'pagado' }];

test('totales de referidos: manda lo que trae el usuario y si falta se suma desde los vouchers', () => {
  assert.deepEqual(plano(totales.totalesDesdeVouchers(vouchers)), { totalGenerado: 150, totalPendiente: 100, totalPagado: 50, saldoInicial: 100 });
  assert.deepEqual(plano(totales.resolverTotalesUsuario({ vouchers })), { saldoInicial: 100, saldoActual: 100, totalGenerado: 150, totalPagado: 50, totalPendiente: 100 });
  // totalGenerado en 0 cae a pendiente + pagado; saldoActual solo se usa si no viene totalPendiente.
  assert.equal(totales.resolverTotalesUsuario({ vouchers: [], saldoActual: 7, totalPagado: 3, totalGenerado: 0 }).totalGenerado, 10);
  assert.deepEqual(plano(membresia.resolverTotalesUsuario({ vouchers })), { saldoActual: 100, totalGenerado: 150, totalPagado: 50, totalPendiente: 100 });
  assert.deepEqual(plano(totales.totalesGlobalesReferidos([{ vouchers }, { vouchers: [], totalPendiente: 5 }])), { generado: 155, pagado: 50, pendiente: 105 });
});

test('cadena de referidos: sube hasta el origen y termina en el beneficiario', () => {
  const usuarios = [{ usuarioId: 'a', correo: 'a@x.co', vouchers: [{ referidoId: 'b' }] }, { usuarioId: 'b', correo: 'b@x.co', vouchers: [{ referidoId: 'c' }] }];
  const r = cadena.buildReferralChain('c', 'b', usuarios, { referidoCorreo: 'c@x.co' });
  assert.deepEqual(plano(r).map((n) => [n.usuarioId, n.correo, n.isOrigen, n.isDestino, n.isCurrent]), [
    ['a', 'a@x.co', true, false, false], ['b', 'b@x.co', false, false, false], ['c', 'c@x.co', false, true, true],
  ]);
});

test('membresía: orden por generación y fecha, y vigencias a 7 días', () => {
  const dia = 86400000;
  const ahora = Date.parse('2026-01-10T00:00:00Z');
  const ref = (id, nivel, offset) => ({ relacionId: id, usuarioId: id, nivel, fechaRelacion: '2026-01-01', membresiaVigencia: offset === null ? null : { fechaVencimiento: new Date(ahora + offset).toISOString() } });
  const lista = [ref('sin', null, null), ref('dos', 2, 8 * dia), ref('uno', 1, 7 * dia), ref('venc', 3, 0)];
  assert.deepEqual(plano(membresia.ordenarPorJerarquia(lista)).map((r) => r.relacionId), ['uno', 'dos', 'venc', 'sin']);
  const v = membresia.clasificarVigencias(lista, ahora);
  assert.deepEqual(plano([v.vencidos.map((r) => r.relacionId), v.porVencer.map((r) => r.relacionId)]), [['venc'], ['uno']]);
});

test('carrito: envío gratis sobre 100.000, manda el total del backend y precio unitario guardado', () => {
  const items = [{ price: 1000, quantity: 2, netSubtotal: 1800, totalConImpuestos: 2142 }];
  assert.deepEqual(plano(carrito.calcularResumenCarrito(items, 0, 342)), { totalItems: 2, subtotal: 1800, tax: 342, shipping: 15000, total: 17142 });
  assert.equal(carrito.calcularResumenCarrito(items, 2000, 0).total, 2000);
  assert.equal(carrito.calcularResumenCarrito([{ price: 100001, quantity: 1 }], 0, 0).shipping, 0);
  assert.equal(carrito.precioUnitarioFinal({ cantidad: 2, precioFinalUnitario: 0, totalConImpuestos: 238, precioUnitario: 100 }), 119);
  assert.equal(carrito.precioUnitarioFinal({ cantidad: 2, totalConImpuestos: 'x', precioUnitario: 100 }), 100);
  assert.deepEqual([carrito.totalLineaCarrito({ price: 5, quantity: 3 }), carrito.baseLineaCarrito({ price: 5, quantity: 3 })], [15, 0]);
  assert.equal(carrito.lineaTieneDescuento({ price: 0, quantity: 0, grossSubtotal: 100, netSubtotal: 90 }), true);
  assert.equal(carrito.totalCantidadesColor({ a: 2, b: '3', c: null }), 5);
});

test('caja POS y pedidos', () => {
  assert.equal(pos.totalVentaPos([{ cantidad: 3, precioUnitario: 200 }]), 600);
  assert.equal(pos.recibidoPos([{ valor: '500' }, { valor: 'x' }, {}]), 500);
  assert.equal(pos.efectivoEsperadoPos({ apertura: { baseEfectivo: 100 }, totales: {} }), 100);
  assert.deepEqual([pos.cambioPos(500, 600), pos.cantidadDigitadaPos(''), pos.precioDigitadoPos(-3)], [0, 1, 0]);
  assert.equal(pedidos.subtotalPedido([{ price: 2.5, quantity: 4 }]), 10);
  assert.equal(pedidos.subtotalPedido(undefined), 0);
  assert.equal(pedidos.filtrarPedidos([{ id: 'ORD-1', address: 'Calle' }], 'call').length, 1);
});

test('numeración de documentos y disponible para venta', () => {
  const filas = [{ codigo: 'A', prefijo: ' REC ', padding: 4, siguiente: 7, activo: true }];
  assert.equal(documentos.nextDocNumero('A', filas).numero, 'REC-0007');
  const c = documentos.consumeDocNumero('A', filas);
  assert.deepEqual([c.numero, c.rows[0].siguiente, filas[0].siguiente], ['REC-0007', 8, 7]);
  assert.equal(documentos.formatDocNumero({ prefijo: 'X', padding: 99 }, -1), 'X-000000000000');
  assert.equal(disponible.calcularDisponibleVenta(10, 3), 7);
  assert.equal(disponible.calcularDisponibleVenta(2, 5), 0);
});
