// Facturación electrónica masiva: qué entra en cada lote y cómo se recorre sin duplicar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const cargar = () => cargarServicio('src/app/utils/carrito/facturacionMasiva.ts');
const pedido = (id, estado, invoiceEstado = 'CONFIRMADO') => ({
  id, invoiceNumber: `F-${id}`, invoiceEstado,
  facturaElectronica: estado ? { id: `e-${id}`, estadoTransmision: estado } : null,
});

test('solo se construye lo que no tiene factura electrónica y no está anulado', async () => {
  const s = await cargar();
  assert.equal(s.puedeConstruir(pedido('1')), true);
  assert.equal(s.puedeConstruir(pedido('2', 'NOT_REQUESTED')), false);
  assert.equal(s.puedeConstruir(pedido('3', null, 'CANCELADO')), false);
});

test('no se reenvía lo que está en envío, enviado o aceptado', async () => {
  const s = await cargar();
  for (const estado of ['NOT_REQUESTED', 'FAILED', 'REJECTED']) assert.equal(s.puedeTransmitir(pedido('1', estado)), true);
  for (const estado of ['PENDING', 'SENT', 'ACCEPTED']) assert.equal(s.puedeTransmitir(pedido('1', estado)), false);
  assert.equal(s.puedeTransmitir(pedido('1')), false);
  assert.equal(s.puedeTransmitir(pedido('1', 'FAILED', 'CANCELADO')), false);
});

test('el lote va en serie y un fallo no detiene los demás', async () => {
  const s = await cargar();
  let activos = 0;
  const r = await s.procesarEnSerie([pedido('1'), pedido('2'), pedido('3')], async (p) => {
    assert.equal(activos, 0);
    activos += 1; await Promise.resolve(); activos -= 1;
    if (p.id === '2') throw new Error('sin resolución');
    return p.id === '3' ? 'omitido' : 'hecho';
  });
  assert.deepEqual(r, { exitosos: 1, omitidos: 1, fallidos: [{ id: '2', numero: 'F-2', motivo: 'sin resolución' }], sinProcesar: 0 });
});

test('se detiene por el límite de peticiones o a solicitud del usuario', async () => {
  const s = await cargar();
  const lote = [pedido('1'), pedido('2'), pedido('3')];
  const limitado = await s.procesarEnSerie(lote, async () => { throw Object.assign(new Error('límite'), { status: 429 }); });
  assert.equal(limitado.fallidos.length, 1);
  assert.equal(limitado.sinProcesar, 2);
  let hechos = 0;
  const detenido = await s.procesarEnSerie(lote, async () => { hechos += 1; return 'hecho'; }, { debeDetener: () => hechos >= 1 });
  assert.equal(detenido.exitosos, 1);
  assert.equal(detenido.sinProcesar, 2);
});
