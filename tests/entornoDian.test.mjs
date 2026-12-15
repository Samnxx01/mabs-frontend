// Indicador del entorno DIAN: normalización de la respuesta y avisos de incoherencia con el ambiente elegido.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const respuesta = (ambiente, extra = {}) => ({
  efectivo: { ambiente, host: 'vpfe-hab.dian.gov.co', hostEndpoint: 'vpfe-hab.dian.gov.co', origen: 'APISDOMINIOS' },
  configurado: { ambiente: 'HABILITACION', tipoAmbiente: '2' },
  certificado: { disponible: true, sujeto: 'CN=Empresa', emisor: 'CN=CA', autofirmado: false, desde: '2026-12-13', hasta: '2028-12-13', algoritmo: 'rsa', bitsLlave: 2048, huellaSha1: 'ab' },
  avisos: [],
  ...extra,
});

test('aEntornoDian devuelve null sin datos y normaliza valores inválidos', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  assert.equal(s.aEntornoDian(null), null);
  assert.equal(s.aEntornoDian({}), null);
  const e = s.aEntornoDian(respuesta('RARO', { avisos: ['x', 2] }));
  assert.equal(e.efectivo.ambiente, 'DESCONOCIDO');
  assert.deepEqual(e.avisos, ['x', '2']);
});

test('sin diferencias no hay avisos; con ambiente elegido distinto al real se avisa', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  const e = s.aEntornoDian(respuesta('HABILITACION'));
  assert.deepEqual(s.avisosDeEntorno(e, 'HABILITACION'), []);
  const avisos = s.avisosDeEntorno(e, 'PRODUCCION');
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /PRODUCCION.*HABILITACION/);
  assert.deepEqual(s.avisosDeEntorno(null, 'PRODUCCION'), []);
});

test('obtenerEntornoDian consulta GET /api/dian/configuracion/entorno', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  globalThis.__calls = [];
  globalThis.__error = undefined;
  globalThis.__resp = { data: respuesta('PRODUCCION') };
  const e = await s.obtenerEntornoDian();
  assert.equal(globalThis.__calls[0].a[0], '/api/dian/configuracion/entorno');
  assert.equal(e.efectivo.ambiente, 'PRODUCCION');
});

test('eventosReintentables ofrece reintento solo en el último evento FAILED de cada factura', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  const ev = (iud, factura, estadoNuevo, createdAt) => ({ iud, electronicInvoiceId: factura, estadoNuevo, createdAt });
  const lista = [
    ev('a1', 'F1', 'PENDING', '2026-12-15T11:14:00Z'),
    ev('a2', 'F1', 'FAILED', '2026-12-15T11:15:00Z'),
    ev('b1', 'F2', 'FAILED', '2026-12-15T10:00:00Z'),
    ev('b2', 'F2', 'SENT', '2026-12-15T10:05:00Z'),
    ev('c1', null, 'FAILED', '2026-12-15T09:00:00Z'),
  ];
  assert.deepEqual([...s.eventosReintentables(lista)], ['a2']);
});

test('el certificado se normaliza y sin datos queda no disponible', async () => {
  const s = await cargarServicio('src/app/services/dianService.ts');
  assert.equal(s.aEntornoDian(respuesta('HABILITACION')).certificado.bitsLlave, 2048);
  const sin = s.aEntornoDian(respuesta('HABILITACION', { certificado: undefined }));
  assert.deepEqual(sin.certificado, { disponible: false, motivo: 'sin información' });
});
