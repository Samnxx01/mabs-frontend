// Hooks y transporte reales, con React, HTTP, identidad, eventos y reloj simulados. Sin navegador ni red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';

const urlHook = new URL('../src/app/hooks/acceso/useRecuperacionesAlta.ts', import.meta.url);
const evento = 'mabs:recuperacion-alta-invalidada';
const diferida = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
const pagina = (id = 'tarea', siguiente = null) => ({ tareas: [{ id, tipo: 'verificacion', estado: 'pendiente', intentos: 0, motivo: null, reintentable: true }], limite: 50, siguiente });
function fixture() {
  let auth = { token: 'sesion-simulada', user: { _id: 'actor-a', rol: 'DIOS', auth: { tenantScope: { tenantSuperAdminId: 'raiz' } } } };
  let listar = async () => pagina(), post = async id => ({ tarea: { id } }), secuencia = 0;
  const lecturas = [], posts = [], intervalos = new Map(), timeouts = new Map(), window = new EventTarget();
  const h = montarHookPuro(urlHook, 'useRecuperacionesAlta', {}, {
    '@/app/providers/AuthProvider': { useAuth: () => auth }, '@/app/utils/esDios': { esUsuarioDios: user => user?.rol === 'DIOS' },
    '@/app/realtime/recuperacionAltaEvents': { RECUPERACION_ALTA_BROWSER_EVENT: evento },
    '@/app/services/acceso/recuperacionAltasService': {
      listarRecuperacionesAlta: (estado, signal, cursor) => { lecturas.push({ estado, signal, cursor }); return listar(estado, signal, cursor); },
      reintentarRecuperacionAlta: id => { posts.push(id); return post(id); },
      conciliarRecuperacionAlta: id => { posts.push('conciliar:'+id); return post(id); },
    },
  }, { AbortController, Error, window,
    setInterval: fn => { const id = ++secuencia; intervalos.set(id, fn); return id; }, clearInterval: id => intervalos.delete(id),
    setTimeout: fn => { const id = ++secuencia; timeouts.set(id, fn); return id; }, clearTimeout: id => timeouts.delete(id),
  });
  h.render();
  return { ...h, lecturas, posts, intervalos, timeouts, window,
    auth: valor => { auth = valor; }, listar: fn => { listar = fn; }, post: fn => { post = fn; },
    abrir: async () => { h.render().setAbierto(true); h.render(); return h.asentar(); },
  };
}

test('panel cerrado o actor fuera de plataforma no inicia HTTP, polling ni reintentos', async () => {
  const h = fixture(); await h.asentar(); assert.equal(h.lecturas.length, 0); assert.equal(h.intervalos.size, 0);
  h.auth({ token: null, user: null }); h.render().setAbierto(true); await h.asentar();
  assert.equal(h.render().permitido, false); await h.render().reintentar('tarea'); assert.equal(h.posts.length, 0); assert.equal(h.lecturas.length, 0);
});
test('apertura carga una pagina, mantiene estados de proceso/revision y permite llegar a las siguientes', async () => {
  const h = fixture(); h.listar(async (_, __, cursor) => pagina(cursor ? 'segunda' : 'primera', cursor ? null : 'cursor-1'));
  await h.abrir(); assert.equal(h.render().tareas[0].id, 'primera'); assert.equal(h.render().siguiente, 'cursor-1');
  h.render().avanzar(); assert.equal(h.render().tareas.length, 0); await h.asentar();
  assert.equal(h.render().tareas[0].id, 'segunda'); assert.equal(h.lecturas.at(-1).cursor, 'cursor-1');
  h.render().setEstado('revision'); await h.asentar(); assert.equal(h.lecturas.at(-1).estado, 'revision'); assert.equal(h.lecturas.at(-1).cursor, '');
});
test('respuesta antigua de otro actor no restaura tareas ni errores y su lectura se aborta', async () => {
  const h = fixture(), antigua = diferida(); h.listar(() => antigua.promise);
  h.render().setAbierto(true); h.render(); const anterior = h.lecturas[0];
  h.auth({ token: 'sesion-b', user: { _id: 'actor-b', rol: 'DIOS', auth: { tenantScope: { tenantSuperAdminId: 'rama-b' } } } });
  h.listar(async () => pagina('actor-b')); assert.equal(h.render().tareas.length, 0); await h.asentar();
  antigua.resolve(pagina('actor-a')); await h.asentar(); assert.equal(h.render().tareas[0].id, 'actor-b'); assert.ok(anterior.signal.aborted);
});
test('refresh mas reciente gana aunque un transporte ignore AbortSignal', async () => {
  const h = fixture(); await h.abrir(); const antigua = diferida(), nueva = diferida(); let n = 0;
  h.listar(() => ++n === 1 ? antigua.promise : nueva.promise);
  const p1 = h.render().refrescar(), p2 = h.render().refrescar(); nueva.resolve(pagina('nueva')); await p2;
  antigua.resolve(pagina('antigua')); await p1; assert.equal(h.render().tareas[0].id, 'nueva');
});
test('doble click comparte un POST y una Promise; GET fallido no repite la escritura confirmada', async () => {
  const h = fixture(); await h.abrir(); const pendiente = diferida(); h.post(() => pendiente.promise);
  const primero = h.render().reintentar('tarea'), doble = h.render().reintentar('tarea'); assert.equal(primero, doble); await h.asentar();
  assert.deepEqual(h.posts, ['tarea']); assert.equal(h.render().reintentando, 'tarea');
  h.listar(async () => { throw new Error('Lectura fallo'); }); pendiente.resolve({ tarea: { id: 'tarea' } }); await primero;
  assert.deepEqual(h.posts, ['tarea']); assert.equal(h.render().reintentando, null); assert.equal(h.render().error, 'Lectura fallo');
});
test('cambio de actor antes de iniciar el POST diferido no actua con la nueva sesion', async () => {
  const h = fixture(); await h.abrir(); const p = h.render().reintentar('tarea');
  h.auth({ token: 'b', user: { _id: 'b', rol: 'DIOS' } }); h.render(); await p; assert.equal(h.posts.length, 0);
});
test('desmontaje o cierre durante POST suprime refresco/errores posteriores del contexto anterior', async () => {
  for (const desmontar of [true, false]) {
    const h = fixture(); await h.abrir(); const pendiente = diferida(); h.post(() => pendiente.promise);
    const p = h.render().reintentar('tarea'); await h.asentar(); const lecturas = h.lecturas.length;
    if (desmontar) h.desmontar(); else { h.render().setAbierto(false); h.render(); }
    pendiente.resolve({ tarea: { id: 'tarea' } }); await p; assert.equal(h.lecturas.length, lecturas); assert.equal(h.intervalos.size, 0);
  }
});
test('avisos se agrupan y polling recupera cambios; cierre elimina timers/listeners', async () => {
  const h = fixture(); await h.abrir(); assert.equal(h.intervalos.size, 1);
  for (let i = 0; i < 10; i++) h.window.dispatchEvent(new Event(evento)); assert.equal(h.timeouts.size, 1);
  const [id, fn] = [...h.timeouts][0]; h.timeouts.delete(id); fn(); await h.asentar(); assert.equal(h.lecturas.length, 2);
  [...h.intervalos.values()][0](); await h.asentar(); assert.equal(h.lecturas.length, 3);
  h.render().setAbierto(false); h.render(); assert.equal(h.intervalos.size, 0); assert.equal(h.timeouts.size, 0);
  h.window.dispatchEvent(new Event(evento)); assert.equal(h.timeouts.size, 0);
});
test('Service preserva endpoint, cancelacion, cursor y POST sin datos de cuenta o permiso', async () => {
  const llamadas = [], resultado = pagina();
  const servicio = cargarTsPuro(new URL('../src/app/services/acceso/recuperacionAltasService.ts', import.meta.url), { '../api': { apiFetch: async (...args) => { llamadas.push(args); return resultado; } } });
  const signal = new AbortController().signal;
  assert.equal(await servicio.listarRecuperacionesAlta('revision', signal, 'cursor'), resultado); await servicio.reintentarRecuperacionAlta('id/con espacios');
  assert.equal(llamadas[0][0], '/api/registro/admin/recuperaciones-alta?estado=revision&despues=cursor'); assert.equal(llamadas[0][1].signal, signal);
  assert.equal(llamadas[1][0], '/api/registro/admin/recuperaciones-alta/id%2Fcon%20espacios/reintentar'); assert.equal(llamadas[1][1].method, 'POST'); assert.equal(llamadas[1][1].body, undefined);
});

test('conciliar y reintentar comparten bloqueo; evidencia ausente muestra mensaje sin reenviar',async()=>{
 const h=fixture();await h.abrir();const pendiente=diferida();h.post(()=>pendiente.promise);
 const primero=h.render().conciliar('tarea'),segundo=h.render().reintentar('tarea');assert.equal(primero,segundo);await h.asentar();assert.deepEqual(h.posts,['conciliar:tarea']);
 pendiente.resolve({confirmado:false,msg:'Sin evidencia; no se reenvio.'});await primero;assert.equal(h.render().mensajeConciliacion,'Sin evidencia; no se reenvio.');assert.equal(h.posts.length,1);
});
test('resultado de conciliacion de otro actor no restaura mensaje ni pagina',async()=>{
 const h=fixture();await h.abrir();const pendiente=diferida();h.post(()=>pendiente.promise);const p=h.render().conciliar('tarea');await h.asentar();
 h.auth({token:'b',user:{_id:'b',rol:'DIOS'}});await h.asentar();const n=h.lecturas.length;pendiente.resolve({msg:'Resultado viejo'});await p;
 assert.equal(h.render().mensajeConciliacion,'');assert.equal(h.lecturas.length,n);
});
test('transporte de conciliacion no acepta confirmacion ni cuenta proporcionada por cliente',async()=>{
 const llamadas=[];const servicio=cargarTsPuro(new URL('../src/app/services/acceso/recuperacionAltasService.ts',import.meta.url),{'../api':{apiFetch:async(...args)=>{llamadas.push(args);return {};}}});
 await servicio.conciliarRecuperacionAlta('id/con espacios');assert.equal(llamadas[0][0],'/api/registro/admin/recuperaciones-alta/id%2Fcon%20espacios/conciliar');assert.equal(JSON.stringify(llamadas[0][1]),JSON.stringify({method:'POST'}));
});
