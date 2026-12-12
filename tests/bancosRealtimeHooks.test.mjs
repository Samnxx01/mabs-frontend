import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';

const events = cargarTsPuro(new URL('../src/app/realtime/bancosRealtimeEvents.ts', import.meta.url));
const tipos = cargarTsPuro(new URL('../src/app/types/perfil/cuentaBancaria.ts', import.meta.url));
const formulario = cargarTsPuro(new URL('../src/app/services/perfil/cuentaBancariaFormulario.ts', import.meta.url));
const diferida = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
function entorno() {
  const listeners = new Map(), timers = new Map(); let seq = 0;
  const window = {
    addEventListener: (name, fn) => { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); },
    removeEventListener: (name, fn) => listeners.get(name)?.delete(fn),
    dispatchEvent: event => { for (const fn of listeners.get(event.type) ?? []) fn(event); return true; },
  };
  const globales = { window, setTimeout: fn => { const id = ++seq; timers.set(id, fn); return id; }, clearTimeout: id => timers.delete(id), CustomEvent: class { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } } };
  return { globales, listeners, timers,
    emitir: scopes => window.dispatchEvent({ type: events.BANCOS_BROWSER_EVENT, detail: { scopes } }),
    flush() { const pending = [...timers.values()]; timers.clear(); pending.forEach(fn => fn()); },
    real(react) { return cargarTsPuro(new URL('../src/app/realtime/useBancosRealtime.ts', import.meta.url), { react, './bancosRealtimeEvents': events }, globales); },
  };
}
const toastDe = avisos => ({ toast: Object.fromEntries(['error', 'success'].map(tipo => [tipo, msg => avisos.push([tipo, msg])])) });
function admin(services = {}, entornoEventos = entorno()) {
  const avisos = [];
  const h = montarHookPuro(new URL('../src/app/hooks/perfil/useBancosCatalogoAdmin.ts', import.meta.url), 'useBancosCatalogoAdmin', { token: 'a' }, react => ({
    '@/app/services/perfil/bancosCatalogoAdminService': { getPerfilSeguridadListarBancosColombia: async () => ({ ok: true, bancos: [] }), postPerfilSeguridadSincronizacionBancosColombia: async () => ({ ok: true, bancos: [] }), ...services },
    '@/app/realtime/useBancosRealtime': entornoEventos.real(react), 'react-toastify': toastDe(avisos),
  }), entornoEventos.globales);
  return { ...h, avisos, eventos: entornoEventos };
}
function cuenta(services = {}, entornoEventos = entorno()) {
  const avisos = [], calls = { docs: 0, tipos: 0, bancos: 0, cuentas: 0, guardar: [], eliminar: [] };
  const h = montarHookPuro(new URL('../src/app/hooks/perfil/useCuentaBancariaForm.ts', import.meta.url), 'useCuentaBancariaForm', { token: 'a', scopeKey: 'sesion-a' }, react => ({
    '@/app/services/perfil/cuentaBancariaFormService': {
      API_BASE_URL: '/api',
      getPerfilSeguridadTipoDocumentos: async () => { calls.docs++; return { ok: true, tipos: [] }; },
      getPerfilSeguridadListarTipoCuentaBancaria: async () => { calls.tipos++; return { ok: true, tipos: [] }; },
      getPerfilSeguridadListarBancosWompi: async () => { calls.bancos++; return { ok: true, bancos: [{ wompiBankId: 'b1', nombre: 'Banco simulado' }] }; },
      getPerfilSeguridadCuentaBancaria: async () => { calls.cuentas++; return { ok: true, cuentas: [{ iud: 'c1', es_principal: true }] }; },
      getApi: async (...args) => { calls.guardar.push(args); return { ok: true }; },
      deletePerfilSeguridadCuentaBancaria: async (...args) => { calls.eliminar.push(args); return { ok: true }; },
      ...services,
    },
    '@/app/services/perfil/cuentaBancariaFormulario': formulario,
    '@/app/types/perfil/cuentaBancaria': tipos,
    '@/app/realtime/useBancosRealtime': entornoEventos.real(react), 'react-toastify': toastDe(avisos),
  }), entornoEventos.globales);
  return { ...h, avisos, calls, eventos: entornoEventos };
}

test('bridge cliente y hook reales: fuente correcta, agrupacion, reconexion y cleanup', async () => {
  const e = entorno(); let calls = 0;
  // Monta el consumidor y su hook realtime real con el mismo runtime de React.
  const reactivo = montarHookPuro(new URL('../src/app/hooks/perfil/useBancosCatalogoAdmin.ts', import.meta.url), 'useBancosCatalogoAdmin', { token: 'a' }, react => ({
    '@/app/realtime/useBancosRealtime': e.real(react), 'react-toastify': toastDe([]),
    '@/app/services/perfil/bancosCatalogoAdminService': { getPerfilSeguridadListarBancosColombia: async () => { calls++; return { ok: true, bancos: [] }; } },
  }), e.globales);
  reactivo.render(); await reactivo.asentar();
  const bridge = cargarTsPuro(new URL('../src/app/realtime/dataRealtime.ts', import.meta.url), {
    'react-toastify': { toast: { info() {} } },
    './notificacionesRealtime': cargarTsPuro(new URL('../src/app/realtime/notificacionesRealtime.ts', import.meta.url)),
    './bancosRealtimeEvents': events,
    './recuperacionAltaEvents': cargarTsPuro(new URL('../src/app/realtime/recuperacionAltaEvents.ts', import.meta.url)),
  }, e.globales);
  const handlers = new Map(); bridge.observarDatosRealtime({ on: (name, fn) => { if (!handlers.has(name)) handlers.set(name, []); handlers.get(name).push(fn); } });
  const socket = (name, payload) => handlers.get(name)?.forEach(fn => fn(payload));
  const recuperacion = cargarTsPuro(new URL('../src/app/realtime/recuperacionAltaEvents.ts', import.meta.url));
  let avisosRecuperacion = 0;
  e.globales.window.addEventListener(recuperacion.RECUPERACION_ALTA_BROWSER_EVENT, () => { avisosRecuperacion++; });
  socket(recuperacion.RECUPERACION_ALTA_SOCKET_EVENT, {}); assert.equal(avisosRecuperacion, 1);
  socket(events.BANCOS_SOCKET_EVENT, { scopes: ['wompi'] }); e.flush(); await reactivo.asentar(); assert.equal(calls, 1);
  for (let i = 0; i < 10; i++) socket(events.BANCOS_SOCKET_EVENT, { scopes: ['colombia'] });
  e.flush(); await reactivo.asentar(); assert.equal(calls, 2);
  socket('connect'); e.flush(); await reactivo.asentar(); assert.equal(calls, 2);
  socket('connect'); e.flush(); await reactivo.asentar(); assert.equal(calls, 3);
  socket(events.BANCOS_SOCKET_EVENT, { scopes: ['colombia'] }); reactivo.desmontar(); e.flush();
  assert.equal(e.listeners.get(events.BANCOS_BROWSER_EVENT).size, 0); assert.equal(calls, 3);
});

test('admin: cambiar sesion descarta lecturas anteriores y callbacks retenidos no sincronizan', async () => {
  const vieja = diferida(), nueva = diferida(); let read = 0, posts = 0;
  const h = admin({ getPerfilSeguridadListarBancosColombia: () => ++read === 1 ? vieja.promise : nueva.promise, postPerfilSeguridadSincronizacionBancosColombia: async () => { posts++; return { ok: true }; } });
  h.render(); const anterior = h.render(); h.render({ token: 'b' });
  nueva.resolve({ ok: true, bancos: [{ iud: 'nuevo' }] }); await h.asentar(); vieja.resolve({ ok: true, bancos: [{ iud: 'viejo' }] }); await h.asentar();
  assert.equal(h.render().bancos[0].iud, 'nuevo'); await anterior.handleSync(); assert.equal(posts, 0);
});

test('admin: doble POST bloqueado; GET anterior no pisa la respuesta del sincronizador', async () => {
  const old = diferida(), post = diferida(); let writes = 0;
  const h = admin({ getPerfilSeguridadListarBancosColombia: () => old.promise, postPerfilSeguridadSincronizacionBancosColombia: async () => { writes++; return post.promise; } });
  h.render(); const estado = h.render(), work = estado.handleSync(); await estado.handleSync(); assert.equal(writes, 1);
  post.resolve({ ok: true, bancos: [{ iud: 'nuevo' }] }); await work;
  old.resolve({ ok: true, bancos: [{ iud: 'viejo' }] }); await h.asentar();
  assert.equal(h.render().bancos[0].iud, 'nuevo'); assert.equal(h.render().syncing, false);
});

test('admin: invalidacion durante POST se reconcilia con un solo GET; no vuelve a sincronizar', async () => {
  const post = diferida(); let reads = 0, writes = 0;
  const h = admin({ getPerfilSeguridadListarBancosColombia: async () => ({ ok: true, bancos: [{ iud: ++reads === 1 ? 'inicial' : 'posterior' }] }), postPerfilSeguridadSincronizacionBancosColombia: async () => { writes++; return post.promise; } });
  h.render(); await h.asentar(); const work = h.render().handleSync();
  h.eventos.emitir(['colombia']); h.eventos.emitir(['colombia']); h.eventos.flush(); await h.asentar(); assert.equal(reads, 1);
  post.resolve({ ok: true, bancos: [{ iud: 'snapshot' }] }); await work; await h.asentar();
  assert.equal(writes, 1); assert.equal(reads, 2); assert.equal(h.render().bancos[0].iud, 'posterior');
});

test('admin: aviso durante un POST de la sesion anterior se reconcilia en la sesion actual', async () => {
  const post = diferida(); let reads = 0;
  const h = admin({ getPerfilSeguridadListarBancosColombia: async () => ({ ok: true, bancos: [{ iud: ++reads < 3 ? 'anterior' : 'actual' }] }), postPerfilSeguridadSincronizacionBancosColombia: () => post.promise });
  h.render(); await h.asentar(); const work = h.render().handleSync();
  h.render({ token: 'b' }); await h.asentar(); h.eventos.emitir(['colombia']); h.eventos.flush(); await h.asentar();
  post.resolve({ ok: true, bancos: [{ iud: 'no-aplicar' }] }); await work; await h.asentar();
  assert.equal(reads, 3); assert.equal(h.render().bancos[0].iud, 'actual'); assert.equal(h.avisos.length, 0);
});

test('realtime: desmontar cancela tambien el callback cuya microtarea ya estaba encolada', async () => {
  const e = entorno(), limpiezas = []; let calls = 0;
  const react = { useRef: value => ({ current: value }), useEffect: fn => limpiezas.push(fn()) };
  const modulo = e.real(react);
  modulo.useBancosRealtime('wompi', () => { calls++; });
  e.emitir(['wompi']); e.flush(); limpiezas.forEach(fn => fn?.()); await Promise.resolve(); await Promise.resolve();
  assert.equal(calls, 0);
});

test('admin: fallo libera POST para reintentar y desmontar suprime notificaciones antiguas', async () => {
  let fail = true; const post = diferida();
  const h = admin({ postPerfilSeguridadSincronizacionBancosColombia: () => fail ? Promise.reject(new Error('fallo')) : post.promise });
  h.render(); await h.asentar(); await h.render().handleSync(); assert.equal(h.render().syncing, false);
  fail = false; const work = h.render().handleSync(); h.desmontar(); post.reject(new Error('viejo')); await work;
  assert.equal(h.avisos.length, 1); assert.equal(h.avisos[0][0], 'error');
});

test('cuentas: guardar recarga solo cuentas y realtime solo bancos, conservando el borrador', async () => {
  const h = cuenta(); h.render(); await h.asentar();
  h.render().handleEdit({ iud: 'c1', nombre_titular: '  Prueba  ', numero_cuenta: '00 11', tipo_cuenta_codigo: 'AHORROS', banco_codigo: 'b1' });
  await h.render().handleSubmit();
  assert.equal(h.calls.docs, 1); assert.equal(h.calls.tipos, 1); assert.equal(h.calls.bancos, 1); assert.equal(h.calls.cuentas, 2);
  assert.equal(h.calls.guardar[0][0], '/api/perfil/seguridad/cuenta-bancaria/c1');
  assert.equal(h.calls.guardar[0][2].nombre_titular, 'Prueba'); assert.equal(h.calls.guardar[0][2].numero_cuenta, '0011');
  h.render().handleCreate(); h.render().handleInputChange('nombre_titular', 'Borrador');
  h.eventos.emitir(['colombia']); h.eventos.flush(); await h.asentar(); assert.equal(h.calls.bancos, 1);
  for (let i = 0; i < 5; i++) h.eventos.emitir(['wompi']); h.eventos.flush(); await h.asentar();
  assert.equal(h.calls.bancos, 2); assert.equal(h.calls.cuentas, 2); assert.equal(h.render().form.nombre_titular, 'Borrador');
});

test('cuentas: cambio de sesion oculta datos privados y descarta respuestas y mutaciones antiguas', async () => {
  const old = diferida(); let reads = 0, writes = 0;
  const h = cuenta({ getPerfilSeguridadCuentaBancaria: () => ++reads === 1 ? old.promise : Promise.resolve({ ok: true, cuentas: [{ iud: 'b' }] }), getApi: async () => { writes++; return { ok: true }; } });
  h.render(); h.render().handleCreate(); const anterior = h.render(); anterior.handleInputChange('nombre_titular', 'No mostrar');
  const siguiente = h.render({ token: 'b', scopeKey: 'sesion-b' }); assert.equal(siguiente.cuentas.length, 0); assert.equal(siguiente.showForm, false); assert.equal(siguiente.form.nombre_titular, '');
  await h.asentar(); old.resolve({ ok: true, cuentas: [{ iud: 'a' }] }); await h.asentar();
  assert.equal(h.render().cuentas[0].iud, 'b'); await anterior.handleSubmit(); assert.equal(writes, 0);
});

test('cuentas: renovar JWT de la misma identidad conserva borrador y no repite los cuatro catalogos', async () => {
  const h = cuenta(); h.render(); await h.asentar(); h.render().handleCreate(); h.render().handleInputChange('nombre_titular', 'Conservar');
  h.render({ token: 'renovado' }); await h.asentar();
  assert.equal(h.render().form.nombre_titular, 'Conservar'); assert.equal(h.render().showForm, true);
  assert.equal(h.calls.cuentas, 1); assert.equal(h.calls.docs, 1); assert.equal(h.calls.bancos, 1);
});

test('cuentas: un guardado no se duplica ni descarta otro borrador abierto durante la espera', async () => {
  const pending = diferida(); let writes = 0;
  const h = cuenta({ getApi: async () => { writes++; return pending.promise; } });
  h.render(); await h.asentar(); h.render().handleCreate(); h.render().handleInputChange('nombre_titular', 'Inicial');
  const e = h.render(), work = e.handleSubmit(); await e.handleSubmit(); assert.equal(writes, 1);
  h.render().handleCreate(); h.render().handleInputChange('nombre_titular', 'Nuevo borrador');
  pending.resolve({ ok: true }); await work;
  assert.equal(h.render().showForm, true); assert.equal(h.render().form.nombre_titular, 'Nuevo borrador');
});

test('cuentas: error de guardar conserva datos para reintentar y comparte lock con eliminar', async () => {
  let falla = true, writes = 0; const p = diferida();
  const h = cuenta({ getApi: async () => { writes++; if (falla) throw new Error('fallo'); return p.promise; } });
  h.render(); await h.asentar(); h.render().handleCreate(); h.render().handleInputChange('nombre_titular', 'Conservar');
  await h.render().handleSubmit(); assert.equal(h.render().form.nombre_titular, 'Conservar'); assert.equal(h.render().saving, false);
  falla = false; const work = h.render().handleSubmit(); h.render().setDeleteId('c1'); await h.render().handleDelete(); assert.equal(h.calls.eliminar.length, 0);
  p.resolve({ ok: true }); await work; assert.equal(writes, 2);
});

test('cuentas: eliminar se deduplica, respeta reintento y no cierra otra confirmacion', async () => {
  let intentos = 0; const p = diferida();
  const h = cuenta({ deletePerfilSeguridadCuentaBancaria: async () => { if (++intentos === 1) return { ok: false, msg: 'fallo' }; return p.promise; } });
  h.render(); await h.asentar(); h.render().setDeleteId('c1'); await h.render().handleDelete(); assert.equal(h.render().deleteId, 'c1');
  const e = h.render(), work = e.handleDelete(); await e.handleDelete(); h.render().setDeleteId('c2');
  p.resolve({ ok: true }); await work;
  assert.equal(intentos, 2); assert.equal(h.render().deleteId, 'c2'); assert.equal(h.render().saving, false);
});

test('cuentas: una carga inicial lenta no reemplaza cuentas recargadas tras guardar', async () => {
  const bancoViejo = diferida(); let bancos = 0, cuentas = 0;
  const h = cuenta({ getPerfilSeguridadListarBancosWompi: () => ++bancos === 1 ? bancoViejo.promise : Promise.resolve({ ok: true, bancos: [] }), getPerfilSeguridadCuentaBancaria: async () => ({ ok: true, cuentas: [{ iud: ++cuentas === 1 ? 'vieja' : 'nueva' }] }) });
  h.render(); h.render().handleCreate(); await h.render().handleSubmit();
  bancoViejo.resolve({ ok: true, bancos: [] }); await h.asentar(); assert.equal(h.render().cuentas[0].iud, 'nueva');
});
