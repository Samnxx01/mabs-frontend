// Pestaña «Enviar prueba» del consultor DIAN: el payload se valida en el servicio, con el motivo exacto, y el resultado se resume.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const valido = {
  numFac: 'SETP1', fecFac: '2026-12-15', horFac: '10:00:00', valFac: 100, valTot: 119, valIva: 19,
  ofe: { nit: '1' }, adq: { nit: '2' }, lineas: [{ id: 1 }],
};

test('interpretarPayloadPrueba acepta un payload completo y explica cada rechazo', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  assert.deepEqual(s.interpretarPayloadPrueba(JSON.stringify(valido)).payload, valido);
  assert.match(s.interpretarPayloadPrueba('{ roto').error, /no es válido/);
  assert.match(s.interpretarPayloadPrueba('[1]').error, /objeto JSON/);
  assert.match(s.interpretarPayloadPrueba(JSON.stringify({ ...valido, ofe: undefined, numFac: '' })).error, /numFac, ofe/);
  assert.match(s.interpretarPayloadPrueba(JSON.stringify({ ...valido, lineas: [] })).error, /al menos una línea/);
});

test('resumenEnvioPrueba dice lo que respondió la DIAN', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  assert.equal(s.resumenEnvioPrueba({ ok: true, data: { ok: true, statusDescription: 'Recibido' } }), 'Recibido');
  assert.equal(s.resumenEnvioPrueba({ ok: false, data: { ok: false, error: 'Certificado vencido' } }), 'Certificado vencido');
  assert.match(s.resumenEnvioPrueba({ ok: false, data: { ok: false } }), /no aceptó/);
});

test('el envío admite cancelar: la señal viaja a apiFetch', async () => {
  globalThis.__calls = [];
  globalThis.__resp = { ok: true };
  const s = await cargarServicio('src/app/services/dianService.ts');
  const control = new AbortController();
  await s.enviarFacturaPrueba(valido, { signal: control.signal });
  const llamada = globalThis.__calls.find((c) => c.fn === 'apiFetch');
  assert.equal(llamada.a[0], '/api/dian/test/enviar');
  assert.equal(llamada.a[1].signal, control.signal);
  assert.equal(s.PLAZO_ENVIO_PRUEBA_MS, 60000);
});
