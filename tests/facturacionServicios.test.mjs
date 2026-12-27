// Facturación por servicios: reglas puras y contrato HTTP (red simulada).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio, prepararRed } from './helpers/bundleServicio.mjs';

const utils = () => cargarServicio('src/app/utils/facturacionServicios.ts');

const concepto = { id: 'c1', codigo: 'SRV-001', nombre: 'Desarrollo', descripcion: '', precioReferencia: 100000 };
const borrador = (u) => ({
  adquirente: { id: 't1' },
  lineas: [u.lineaDesdeConcepto(concepto, 'u1')],
  formaPago: 'CONTADO', fechaVencimiento: '2026-01-01', metodoPagoId: 'm1', observaciones: ' nota ',
});

test('la solicitud lleva solo los campos del contrato', async () => {
  const u = await utils();
  assert.deepEqual(u.solicitudFactura(borrador(u), 'clave-1'), {
    claveIdempotencia: 'clave-1',
    terceroId: 't1',
    lineas: [{ conceptoId: 'c1', descripcion: 'Desarrollo', cantidad: 1, valorUnitario: 100000 }],
    formaPago: 'CONTADO',
    fechaVencimiento: null,
    metodoPagoId: 'm1',
    observaciones: 'nota',
  });
});

test('el crédito exige vencimiento no anterior a la emisión y la cantidad debe ser positiva', async () => {
  const u = await utils();
  const f = { ...borrador(u), formaPago: 'CREDITO' };
  assert.equal(u.erroresFactura(f, '2026-12-27').length, 1);
  assert.deepEqual(u.erroresFactura({ ...f, fechaVencimiento: '2026-12-27' }, '2026-12-27'), []);
  const mala = { ...borrador(u), lineas: [{ ...borrador(u).lineas[0], cantidad: '0', valorUnitario: '' }] };
  assert.equal(u.erroresFactura(mala, '2026-12-27').length, 2);
});

test('un concepto gravado exige reglas; el PDF solo se ofrece aceptada', async () => {
  const u = await utils();
  const b = { ...u.borradorDeConcepto(null), codigo: 'a', nombre: 'b', tratamientoIva: 'GRAVADO' };
  assert.equal(u.erroresConcepto(b).length, 1);
  assert.equal(u.datosConcepto(b).codigoUnidadDian, '94');
  assert.equal(u.motivoSinPdf('ACCEPTED'), null);
  assert.match(u.motivoSinPdf('FAILED'), /falló/);
});

test('emitir usa POST /api/billing/facturas-servicios y normaliza la respuesta', async () => {
  const s = await cargarServicio('src/app/services/facturacion/facturaServicioService.ts');
  prepararRed({ ok: true, data: { id: 'f1', numero: 'SETT1', cufe: 'x', totales: { subtotal: 10, impuestos: 2, total: 12 }, estadoTransmision: 'PENDING' } });
  const factura = await s.emitirFacturaServicios({ claveIdempotencia: 'k' });
  assert.equal(globalThis.__calls[0].a[0], '/api/billing/facturas-servicios');
  assert.equal(globalThis.__calls[0].a[1].method, 'POST');
  assert.deepEqual(factura, { id: 'f1', numero: 'SETT1', cufe: 'x', subtotal: 10, impuestos: 2, total: 12, estadoTransmision: 'PENDING' });
  assert.throws(() => s.aFacturaEmitida(null), /no devolvió/);
});
