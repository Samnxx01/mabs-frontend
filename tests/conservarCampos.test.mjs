// Conservar lo escrito al recargar (services/comun/conservarCampos.ts): reglas puras de qué se guarda y cuándo se restaura.
// La parte que toca el DOM se comprobó aparte en Chrome real; aquí no se usa red ni navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarServicio } from './helpers/bundleServicio.mjs';

const RUTA = 'src/app/services/comun/conservarCampos.ts';
const campo = (extra = {}) => ({ etiqueta: 'NIT', nombre: '', tipo: 'text', tag: 'INPUT', autocomplete: '', enFormularioConClave: false, ...extra });

test('nunca se guardan contraseñas, archivos, tarjetas, claves/PIN ni formularios con contraseña', async () => {
  const s = await cargarServicio(RUTA);
  assert.equal(s.esCampoGuardable(campo()), true);
  assert.equal(s.esCampoGuardable(campo({ tag: 'SELECT', tipo: 'select' })), true);
  for (const tipo of ['password', 'file', 'hidden', 'submit']) assert.equal(s.esCampoGuardable(campo({ tipo })), false, tipo);
  for (const etiqueta of ['PIN del software', 'Clave técnica', 'Contraseña', 'Número de tarjeta', 'CVV', 'Token']) assert.equal(s.esCampoGuardable(campo({ etiqueta })), false, etiqueta);
  assert.equal(s.esCampoGuardable(campo({ nombre: 'card_number' })), false);
  assert.equal(s.esCampoGuardable(campo({ autocomplete: 'cc-number' })), false);
  assert.equal(s.esCampoGuardable(campo({ enFormularioConClave: true })), false);
});

test('las claves distinguen campos iguales por su orden', async () => {
  const s = await cargarServicio(RUTA);
  const base = s.claveBase(campo({ etiqueta: 'Prefijo' }));
  assert.deepEqual(s.asignarClaves([base, s.claveBase(campo()), base]), [`${base}#0`, `${s.claveBase(campo())}#0`, `${base}#1`]);
});

test('solo se restaura tras una recarga, en la misma ruta y dentro de la vigencia', async () => {
  const s = await cargarServicio(RUTA);
  const ahora = 1_000_000;
  const borrador = { ruta: '/admin/dian', guardadoEn: ahora - 60_000, campos: [{ clave: 'k', valor: 'v' }] };
  assert.equal(s.camposARestaurar(borrador, '/admin/dian', true, ahora).length, 1);
  assert.equal(s.camposARestaurar(borrador, '/admin/dian', false, ahora).length, 0, 'navegar no es recargar');
  assert.equal(s.camposARestaurar(borrador, '/admin/otra', true, ahora).length, 0, 'otra ruta');
  assert.equal(s.camposARestaurar({ ...borrador, guardadoEn: ahora - s.VIGENCIA_BORRADOR_MS - 1 }, '/admin/dian', true, ahora).length, 0, 'vencido');
  assert.equal(s.camposARestaurar(null, '/admin/dian', true, ahora).length, 0);
});
