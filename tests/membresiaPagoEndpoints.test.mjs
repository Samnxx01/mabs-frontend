// Contrato de los services de compra y pago de membresia con el backend, con la red SIMULADA. La compra
// (POST .../crear/{crearmembresia|mi-membresia}/{token}) la cubre membershipSessionCheckout.test.mjs.
// /api/wompi/crear-pago no tiene consumo en el frontend por decision del usuario.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const pago = await cargarServicio('src/app/services/membresia/membershipPaymentService.ts');
const propia = await cargarServicio('src/app/services/membershipService.ts');
const metodos = await cargarServicio('src/app/services/metodoPagoService.ts');

const M = '/api/membresia/seguridad';
const REF = `${M}/listar/parametrizacion/membresia/referido`;

test('inicio de compra conserva endpoint, payload, cabeceras y status HTTP para sesión e invitado', async () => {
  const body = { membresiaId: 'plan', turnstileToken: 'captcha-simulado', emailInvitado: 'prueba@example.test' };
  for (const conSesion of [true, false]) {
    const headers = conSesion ? { Authorization: 'Bearer simulado', referidos: 'token' } : { 'x-sin-sesion': '1', referidos: 'token' };
    prepararRed({ status: 422, data: { success: false, msg: 'validación' } });
    const resultado = await pago.iniciarCompraMembresia(conSesion, 'token', body, headers);
    assert.equal(resultado.status, 422);
    const llamada = llamadasSerializadas()[0];
    assert.equal(llamada.fn, 'axiosClient.post');
    assert.match(llamada.a[0], conSesion ? /crear\/mi-membresia\/token$/ : /crear\/crearmembresia\/token$/);
    assert.deepEqual(llamada.a[1], body);
    assert.deepEqual(llamada.a[2].headers, headers);
  }
  prepararRed(null, new Error('transporte caído'));
  await assert.rejects(pago.iniciarCompraMembresia(false, 'token', body, {}), /transporte caído/);
});

const conFallo = async (llamar, statuses) => {
  for (const status of [...statuses, 0]) {
    const fallo = Object.assign(new Error(`status ${status}`), { status: status || undefined });
    prepararRed({});
    globalThis.__error = fallo;
    try { await assert.rejects(async () => llamar(), (e) => e === fallo); } finally { globalThis.__error = null; }
  }
};

test('cancelar enlace: POST con las cabeceras del referido; propaga 401, 409, 500, 503 y fallo de red', async () => {
  prepararRed({ success: true });
  await pago.postMembresiaSeguridadCancelarEnlacePago({ referidos: 't' });
  const [url, opciones] = llamadasSerializadas()[0].a;
  assert.equal(url, `${M}/cancelar/enlace-pago`);
  assert.deepEqual([opciones.method, opciones.logoutOn401, opciones.headers.referidos], ['POST', false, 't']);
  await conFallo(() => pago.postMembresiaSeguridadCancelarEnlacePago({}), [401, 409, 500, 503]);
});

test('planes del enlace: GET sin sesion con ref y membresiaOrigenId; propaga 401, 403, 409, 429, 500', async () => {
  prepararRed({ success: true, data: [] });
  await pago.getSeguridadListarParametrizacionMembresiaReferido('a b', new URLSearchParams('membresiaOrigenId=m1'), { referidos: 'a b' });
  const [url, opciones] = llamadasSerializadas()[0].a;
  assert.equal(url, `${REF}?ref=a%20b&membresiaOrigenId=m1`);
  assert.deepEqual([opciones.method, opciones.useAuth, opciones.logoutOn401], ['GET', false, false]);
  await conFallo(() => pago.getSeguridadListarParametrizacionMembresiaReferido('t', new URLSearchParams(), {}), [401, 403, 409, 429, 500]);
});

test('estado del pago: GET por referencia sin lanzar por status', async () => {
  prepararRed({ status: 404, data: { msg: 'Pago no encontrado' } });
  const respuesta = await pago.consultarEstadoPagoMembresia('REF-1', { referidos: 't' });
  assert.equal(respuesta.status, 404);
  const llamada = llamadasSerializadas()[0];
  assert.equal(llamada.fn, 'axiosClient.get');
  assert.match(llamada.a[0], /\/membresia\/seguridad\/consultar\/estado\/REF-1$/);
  assert.equal(llamada.a[1].headers.referidos, 't');
});

test('mi membresia: mapea data, reutiliza la copia y propaga errores', async () => {
  prepararRed({ success: true, data: { membresia: null, renovacion: null, referidor: null } });
  propia.invalidarMiMembresiaCache();
  const datos = await propia.getMiMembresia();
  assert.equal(datos.membresia, null);
  await propia.getMiMembresia();
  assert.equal(llamadasSerializadas().length, 1);
  assert.equal(llamadasSerializadas()[0].a[0], `${M}/mi-membresia`);
  await conFallo(() => propia.getMiMembresia(true), [401, 403, 429, 500]);
});

test('metodos de pago del enlace: sin sesion cuando hay token; mapea data', async () => {
  const servicio = metodos.default?.listarPadresReferido ? metodos.default : metodos.metodoPagoService;
  prepararRed({ success: true, data: [{ codigo: 'CARD' }] });
  assert.deepEqual(await servicio.listarPadresReferido('tok'), [{ codigo: 'CARD' }]);
  const [url, opciones] = llamadasSerializadas()[0].a;
  assert.equal(url, `${M}/listar/metodos-pago/referido`);
  assert.deepEqual([opciones.method, opciones.useAuth], ['GET', false]);
  await conFallo(() => servicio.listarPadresReferido('tok'), [401, 429, 500]);
});

test('el frontend no consume POST /api/wompi/crear-pago', () => {
  const buscar = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? buscar(`${dir}/${e.name}`)
    : /\.(tsx?|jsx?)$/.test(e.name) && readFileSync(`${dir}/${e.name}`, 'utf8').includes('wompi/crear-pago') ? [`${dir}/${e.name}`] : []));
  assert.deepEqual(buscar('src'), []);
});
