// Fija las reglas que se sacaron de NotificacionesEnlaceReferido y GovernanceButtonScopeProvider.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const aviso = await cargarServicio('src/app/services/referidos/avisoEnlaceActividad.ts');
const alcance = await cargarServicio('src/app/services/gobernanza/alcanceBotones.ts');
const plano = (x) => JSON.parse(JSON.stringify(x));

test('aviso de enlace: mensaje, tono e identificador', () => {
  const comision = { tipo: 'COMISION', pipeline: 'B', monto: 1500, generacion: 2, referidoId: null, fecha: 'f' };
  assert.match(aviso.mensajeDe(comision), /^Se generó una comisión de .*1\.500.*\(generación 2\) por tu generador de enlace de ventas \(pipeline B\)\.$/);
  assert.equal(aviso.mensajeDe({ ...comision, monto: 0, generacion: 0 }), 'Se generó una comisión por tu generador de enlace de ventas (pipeline B).');
  assert.equal(aviso.mensajeDe({ tipo: 'ENTRADA', pipeline: 'A' }), 'Alguien abrió tu enlace de referidos (pipeline A).');
  assert.deepEqual(['COMISION', 'PAGO_APROBADO', 'ENTRADA', 'REGISTRO'].map((tipo) => aviso.esActividadDeExito({ tipo })), [true, true, false, false]);
  assert.equal(aviso.idAvisoEnlace(comision), 'enlace-COMISION-B-f');
});

test('alcance de botones: sin catálogo no bloquea; permitidos son los activos y disponibles', () => {
  assert.equal(alcance.resolverAlcanceBotones([]), alcance.ALCANCE_SIN_CONFIGURAR);
  assert.deepEqual(plano(alcance.resolverAlcanceBotones([{ buttonId: ' a ' }, { buttonId: 'a' }, { buttonId: 'b', disponible: false }, { buttonId: 'c', estado: false }, {}])),
    { configured: true, configuredIds: ['a', 'b'], allowedIds: ['a'] });
});
