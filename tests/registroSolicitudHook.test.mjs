// Hooks reales, formularios/temporizadores/transporte simulados: sin navegador, captcha ni HTTP reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';

const tipos = cargarTsPuro(new URL('../src/app/types/acceso/registro.ts', import.meta.url), { zod: { z } });
const diferida = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
const data = { email: 'nuevo@example.com', password: 'clave-simulada', confirmPassword: 'clave-simulada' };
function fixture({ disponible = async () => ({ disponible: true }), registrar = async () => ({ correoVerificacionEnviado: true }) } = {}) {
  const errors = new Map(), avisos = [], posts = [], reads = [], timers = new Map(), rutas = [];
  let email = data.email, seq = 0, resets = 0;
  const captcha = { ready: true, token: 'captcha-simulado', reset: () => { resets++; } };
  const form = { getValues: () => email, setError: (key, error) => errors.set(key, error), clearErrors: key => errors.delete(key) };
  const h = montarHookPuro(new URL('../src/app/hooks/acceso/useRegistroSolicitud.ts', import.meta.url), 'useRegistroSolicitud', { form, captcha, rol: 'CLIENTE', navigate: path => rutas.push(path) }, {
    zod: { z }, 'react-toastify': { toast: Object.fromEntries(['success', 'warning', 'error'].map(tipo => [tipo, msg => avisos.push([tipo, msg])])) },
    '@/app/types/acceso/registro': tipos,
    '@/app/services/clientService': { registerClient: async payload => { posts.push(payload); return registrar(payload); } },
    '@/app/services/acceso/registroService': { getRegistroCorreoDisponible: correo => { reads.push(correo); return disponible(correo); } },
    '@/app/services/governedNavigation': { getGovernedLoginPath: () => '/login-gobernado' },
  }, { setTimeout: fn => { const id = ++seq; timers.set(id, fn); return id; }, clearTimeout: id => timers.delete(id) });
  h.render(); h.render();
  return { ...h, errors, avisos, posts, reads, timers, rutas, captcha, resets: () => resets,
    email(value) { email = value; h.render().invalidarCorreo(); },
    flush() { const pending = [...timers.values()]; timers.clear(); pending.forEach(fn => fn()); },
  };
}
test('blur y submit comparten consulta pendiente; doble submit envia un solo POST con contrato normalizado', async () => {
  const lectura = diferida(), post = diferida();
  const h = fixture({ disponible: () => lectura.promise, registrar: () => post.promise });
  const first = h.render().comprobarCorreo(); const submit = h.render().onValidSubmit({ ...data, email: ' NUEVO@EXAMPLE.COM ' });
  await h.render().onValidSubmit(data); await h.asentar(); assert.equal(h.reads.length, 1);
  lectura.resolve({ disponible: true }); await h.asentar(); assert.equal(h.posts.length, 1);
  assert.deepEqual({ ...h.posts[0] }, { email: data.email, password: data.password, rol: 'CLIENTE', turnstileToken: 'captcha-simulado' });
  post.resolve({ correoVerificacionEnviado: true }); await Promise.all([first, submit]);
  await h.render().onValidSubmit(data); assert.equal(h.posts.length, 1);
  h.flush(); assert.deepEqual(h.rutas, ['/login-gobernado']); assert.equal(h.avisos[0][0], 'success');
});
test('respuestas de correos anteriores no limpian errores ni loading de la consulta vigente', async () => {
  const viejo = diferida(), nuevo = diferida(); const h = fixture({ disponible: email => email === data.email ? viejo.promise : nuevo.promise });
  const p1 = h.render().comprobarCorreo(); h.email('otro@example.com'); const p2 = h.render().comprobarCorreo();
  viejo.resolve({ disponible: false }); assert.equal(await p1, false); assert.equal(h.render().checkingEmail, true); assert.equal(h.errors.size, 0);
  nuevo.resolve({ disponible: false }); assert.equal(await p2, false); assert.match(h.errors.get('email').message, /ya está registrado/);
  assert.equal(h.render().checkingEmail, false); assert.equal(h.posts.length, 0);
});
test('cambiar correo durante preflight no registra datos anteriores aunque vuelva al mismo valor', async () => {
  const old = diferida(), h = fixture({ disponible: () => old.promise });
  const p = h.render().onValidSubmit(data); await h.asentar();
  h.email('otra@example.com'); h.email(data.email); old.resolve({ disponible: true }); await p;
  assert.equal(h.posts.length, 0); assert.equal(h.render().isSubmitting, false);
});
test('fallo de disponibilidad no aplica error al correo nuevo; la lectura completada se consulta de nuevo', async () => {
  const old = diferida(); let attempts = 0;
  const h = fixture({ disponible: () => ++attempts === 1 ? old.promise : Promise.resolve({ disponible: true }) });
  const p = h.render().comprobarCorreo(); await h.asentar(); h.email('otro@example.com'); old.reject(new Error('sin red'));
  assert.equal(await p, false); assert.equal(h.errors.size, 0);
  assert.equal(await h.render().comprobarCorreo(), true); assert.equal(await h.render().comprobarCorreo(), true); assert.equal(h.reads.length, 3);
});
test('fallo vigente de disponibilidad muestra error recuperable y libera submit sin consumir captcha', async () => {
  let fail = true; const h = fixture({ disponible: async () => { if (fail) throw new Error('sin red'); return { disponible: true }; } });
  await h.render().onValidSubmit(data); assert.equal(h.render().isSubmitting, false); assert.match(h.errors.get('email').message, /No se pudo validar/);
  assert.equal(h.resets(), 0); fail = false; await h.render().onValidSubmit(data); assert.equal(h.posts.length, 1);
});
test('captcha expirado durante disponibilidad no envia POST y mantiene reintento posible', async () => {
  const old = diferida(), h = fixture({ disponible: () => old.promise }); const p = h.render().onValidSubmit(data);
  h.render({ captcha: { ...h.captcha, ready: false, token: '' } }); old.resolve({ disponible: true }); await p;
  assert.equal(h.posts.length, 0); assert.equal(h.render().isSubmitting, false); assert.equal(h.avisos[0][0], 'warning');
});
test('conflicto de alta solo marca el mismo correo y un fallo permite reintentar con captcha reiniciado', async () => {
  const fallo = diferida(); let attempts = 0;
  const h = fixture({ registrar: () => ++attempts === 1 ? fallo.promise : Promise.resolve({ correoVerificacionEnviado: true }) });
  const p = h.render().onValidSubmit(data); await h.asentar(); h.email('otro@example.com');
  fallo.reject(Object.assign(new Error('conflicto'), { status: 409 })); await p;
  assert.equal(h.errors.size, 0); assert.equal(h.resets(), 1); assert.equal(h.render().isSubmitting, false);
  await h.render().onValidSubmit({ ...data, email: 'otro@example.com' }); assert.equal(h.posts.length, 2);
});
test('error tecnico abre dialogo y no navega; onInvalid no libera una operacion en curso', async () => {
  const fallo = diferida(), h = fixture({ registrar: () => fallo.promise }); const p = h.render().onValidSubmit(data);
  await h.asentar(); h.render().onFormInvalid({}); assert.equal(h.render().isSubmitting, true);
  fallo.reject(new Error('Servicio no disponible')); await p;
  assert.equal(h.render().dialogOpen, true); assert.equal(h.render().dialogMessage, 'Servicio no disponible');
  h.render().handleCloseDialog(); assert.equal(h.render().dialogOpen, false); assert.equal(h.timers.size, 0);
});
test('cuenta confirmada con correo fallido advierte y no vuelve a crear la cuenta', async () => {
  const h = fixture({ registrar: async () => ({ correoVerificacionEnviado: false, msg: 'Cuenta creada; contacta soporte.' }) });
  await h.render().onValidSubmit(data); assert.deepEqual(h.avisos, [['warning', 'Cuenta creada; contacta soporte.']]);
  await h.render().onValidSubmit(data); assert.equal(h.posts.length, 1); assert.equal(h.render().isSubmitting, true);
  h.flush(); assert.deepEqual(h.rutas, ['/login-gobernado']);
});
test('desmontaje suprime errores/exitos pendientes y cancela redireccion ya programada', async () => {
  for (const error of [false, true]) {
    const post = diferida(), h = fixture({ registrar: () => post.promise }); const p = h.render().onValidSubmit(data);
    await h.asentar(); h.desmontar();
    if (error) post.reject(new Error('viejo')); else post.resolve({ correoVerificacionEnviado: true });
    await p; h.flush(); assert.equal(h.avisos.length, 0); assert.equal(h.rutas.length, 0); assert.equal(h.resets(), 0);
  }
  const h = fixture(); await h.render().onValidSubmit(data); assert.equal(h.timers.size, 1);
  h.desmontar(); h.flush(); assert.equal(h.rutas.length, 0);
});
test('cambio de rol invalida callbacks retenidos y respuestas, incluso al volver al rol anterior', async () => {
  const post = diferida(), h = fixture({ registrar: () => post.promise });
  const anterior = h.render(); const p = anterior.onValidSubmit(data); await h.asentar();
  h.render({ rol: 'INVITADO' }); h.render({ rol: 'CLIENTE' });
  post.resolve({ correoVerificacionEnviado: true }); await p; await anterior.onValidSubmit(data);
  assert.equal(h.avisos.length, 0); assert.equal(h.timers.size, 0); assert.equal(h.posts.length, 1);
});
test('fallo tardio no consume otro captcha resuelto mientras esperaba el POST', async () => {
  const post = diferida(), h = fixture({ registrar: () => post.promise }); const p = h.render().onValidSubmit(data);
  await h.asentar(); h.render({ captcha: { ...h.captcha, token: 'captcha-nuevo' } });
  post.reject(new Error('fallo anterior')); await p;
  assert.equal(h.resets(), 0); assert.equal(h.render().isSubmitting, false);
});
test('cambiar contexto tras exito cancela navegacion anterior y permite usar el nuevo formulario', async () => {
  const h = fixture(); await h.render().onValidSubmit(data); assert.equal(h.timers.size, 1);
  h.render({ rol: 'INVITADO' }); h.flush(); assert.equal(h.rutas.length, 0); assert.equal(h.render().isSubmitting, false);
  h.email('invitado@example.com'); await h.render().onValidSubmit({ ...data, email: 'invitado@example.com' });
  assert.equal(h.posts.length, 2); assert.equal(h.posts[1].rol, 'INVITADO');
});
