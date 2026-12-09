import test from 'node:test';
import assert from 'node:assert/strict';
import { resumirRespuestaWompi } from '../src/app/presentation/pages/admin/hooks/wompiRespuestaResumen.ts';

const dato = (r, etiqueta) => r.datos.find((d) => d.etiqueta === etiqueta)?.valor;

test('pago cerrado por el sistema por vencimiento: se explica en lenguaje claro', () => {
  const r = resumirRespuestaWompi({
    status: 'DECLINED', reference: 'CARRITO_ITEMS-000007', expiredByJob: true, expiredAt: '2026-11-17T23:02:00.414-05:00',
    expirationMinutes: 30, previousStatus: 'CREATED', wompiLastKnown: null,
  });
  assert.equal(r.titulo, 'Pago expirado');
  assert.equal(r.tono, 'aviso');
  assert.match(r.descripcion, /no completó el pago en 30 minutos/);
  assert.equal(dato(r, 'Referencia'), 'CARRITO_ITEMS-000007');
  assert.equal(dato(r, 'Estado anterior'), 'Pago iniciado');
  assert.match(dato(r, 'Venció'), /2026/);
});

test('transacción estándar de Wompi aprobada: monto en pesos, método y tarjeta', () => {
  const r = resumirRespuestaWompi({ data: { transaction: {
    id: '1234-5678', status: 'APPROVED', reference: 'REF-1', amount_in_cents: 2500000, currency: 'COP',
    payment_method_type: 'CARD', payment_method: { type: 'CARD', extra: { brand: 'VISA', last_four: '4242', name: 'Ana Pérez' } },
    customer_email: 'ana@correo.com', created_at: '2026-11-17T10:00:00.000Z', finalized_at: '2026-11-17T10:00:05.000Z',
  } } });
  assert.equal(r.titulo, 'Pago aprobado');
  assert.equal(r.tono, 'ok');
  assert.match(dato(r, 'Monto'), /25\.000/);
  assert.equal(dato(r, 'Método de pago'), 'Tarjeta');
  assert.equal(dato(r, 'Tarjeta'), 'VISA terminada en 4242');
  assert.equal(dato(r, 'Transacción'), '1234-5678');
  assert.equal(r.motivo, null);
});

test('rechazo con mensaje de Wompi: el motivo se separa', () => {
  const r = resumirRespuestaWompi({ transaction: { status: 'DECLINED', status_message: 'Fondos insuficientes', payment_method_type: 'NEQUI' } });
  assert.equal(r.titulo, 'Pago rechazado');
  assert.equal(r.tono, 'error');
  assert.equal(r.motivo, 'Fondos insuficientes');
  assert.equal(dato(r, 'Método de pago'), 'Nequi');
});

test('datos inesperados o vacíos no lanzan', () => {
  for (const entrada of [null, undefined, {}, { status: 'RARO' }, { data: 5 }]) {
    const r = resumirRespuestaWompi(entrada);
    assert.ok(r.titulo);
    assert.ok(Array.isArray(r.datos));
  }
  assert.equal(resumirRespuestaWompi({ status: 'RARO' }).tono, 'neutro');
});
