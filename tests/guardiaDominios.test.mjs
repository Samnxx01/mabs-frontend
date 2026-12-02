// Guardia de dominios del frontend: normalización de hosts, store de dominios permitidos, invalidación por evento de socket
// y rechazo de un host no permitido ANTES de que la petición salga. Sin red: la capa HTTP está simulada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

/** Empaqueta un módulo puro (sin red) tal cual, resolviendo el alias @/. */
async function cargarModulo(rel) {
  const abs = path.join(process.cwd(), rel);
  const salida = await build({
    entryPoints: [abs], bundle: true, write: false, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    alias: { '@': path.join(process.cwd(), 'src') },
  });
  const archivo = path.join(mkdtempSync(path.join(tmpdir(), 'mabs-dom-')), 'm.mjs');
  writeFileSync(archivo, salida.outputFiles[0].text, 'utf8');
  return import(pathToFileURL(archivo).href);
}

test('normaliza y cubre hosts: exacto, comodin, protocolo y puerto', async () => {
  const { normalizarDominio, hostCubreDestino } = await cargarModulo('src/app/services/comun/dominioHost.ts');
  assert.equal(normalizarDominio('HTTPS://Production.Wompi.co:443/v1/tokens').hostname, 'production.wompi.co');
  assert.equal(normalizarDominio('https://user:pw@x.test'), null);
  assert.ok(hostCubreDestino('https://production.wompi.co', 'https://production.wompi.co/v1/tokens/cards'));
  assert.ok(!hostCubreDestino('https://production.wompi.co', 'http://production.wompi.co/v1'));
  assert.ok(!hostCubreDestino('https://co.dolarapi.com', 'https://co.dolarapi.com.evil.test/x'));
  assert.ok(hostCubreDestino('*.dolarapi.com', 'https://co.dolarapi.com/v1/trm'));
});

test('guardia: API propia pasa; host no permitido se rechaza antes de salir; lista vacia o caida deja pasar (fail-open)', async () => {
  const g = await cargarModulo('src/app/services/comun/guardiaHostSaliente.ts');
  const propios = ['https://api.mabs.test'];
  let consultas = 0;
  g.registrarProveedorHostsPermitidos(async () => { consultas += 1; return ['https://production.wompi.co']; });
  await g.validarHostSaliente('/api/login', propios);
  await g.validarHostSaliente('https://api.mabs.test/api/x', propios);
  assert.equal(consultas, 0, 'la API propia no consulta la lista');
  await g.validarHostSaliente('https://production.wompi.co/v1/tokens/cards', propios);
  await assert.rejects(g.validarHostSaliente('https://malo.test/robar', propios), (e) => e.code === 'DOMINIO_NO_PERMITIDO' && e.host === 'malo.test');
  g.registrarProveedorHostsPermitidos(async () => []);
  await g.validarHostSaliente('https://cualquiera.test', propios);
  g.registrarProveedorHostsPermitidos(async () => { throw new Error('caido'); });
  await g.validarHostSaliente('https://cualquiera.test', propios);
  g.registrarProveedorHostsPermitidos(null);
});

test('store: una sola consulta compartida, cache y re-consulta tras DOMINIOS_INVALIDADOS por socket', async () => {
  globalThis.window = new EventTarget();
  const s = await cargarServicio('src/app/services/dominiosPermitidosService.ts');
  prepararRed({ ok: true, hosts: ['https://production.wompi.co'], version: 'v1' });
  const desinstalar = s.instalarGuardiaDominios();
  const [a, b] = await Promise.all([s.obtenerHostsPermitidos(), s.obtenerHostsPermitidos()]);
  assert.deepEqual(a, ['https://production.wompi.co']);
  assert.deepEqual(b, a);
  await s.obtenerHostsPermitidos();
  const llamadas = () => llamadasSerializadas().filter((c) => c.a[0] === '/api/seguridad/dominios-permitidos');
  assert.equal(llamadas().length, 1, 'cacheado y compartido');
  assert.equal(s.versionDominiosPermitidos(), 'v1');

  prepararRed({ ok: true, hosts: ['https://production.wompi.co', 'https://co.dolarapi.com'], version: 'v2' });
  window.dispatchEvent(new CustomEvent('mabs:dominios-invalidados', { detail: { scopes: ['dominios'] } }));
  assert.equal(s.versionDominiosPermitidos(), null, 'el evento descarta la lista');
  assert.equal((await s.obtenerHostsPermitidos()).length, 2);
  assert.equal(llamadas().length, 1, 'tras invalidar se volvio a consultar una vez');
  desinstalar();
  delete globalThis.window;
});

test('tokenizacion Wompi usa la URL de config y el hook no lleva URLs quemadas', async () => {
  const s = await cargarServicio('src/app/services/wompiTokenizacionService.ts');
  prepararRed({ status: 200, data: { data: { id: 'tok' } } });
  await s.tokenizarTarjetaWompi({ number: '4242' }, 'pub_key');
  const [llamada] = llamadasSerializadas();
  assert.equal(llamada.fn, 'axiosClient.post');
  assert.match(llamada.a[0], /^https:\/\/production\.wompi\.co\/v1\/tokens\/cards$/);
  assert.equal(llamada.a[2].headers.Authorization, 'Bearer pub_key');

  const { readFileSync } = await import('node:fs');
  for (const f of ['src/app/hooks/useCartCheckoutPayment.ts', 'src/app/hooks/useMembershipPaymentForm.ts', 'src/app/presentation/pages/admin/components/hooks/inventarioTrmConfiguracionTabTipos.ts']) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /https?:\/\/(production\.wompi|co\.dolarapi)/, `${f} no debe llevar URLs quemadas`);
  }
});

test('el puente de socket convierte DOMINIOS_INVALIDADOS, API_CONSUMOS y bloqueo de formularios en eventos de ventana (y avisa al reconectar)', async () => {
  globalThis.window = new EventTarget();
  const d = await cargarModulo('src/app/realtime/dataRealtime.ts');
  const manejadores = {};
  const socket = { on: (evento, fn) => { (manejadores[evento] ||= []).push(fn); } };
  const emitir = (evento, dato) => manejadores[evento].forEach((fn) => fn(dato));
  d.observarDatosRealtime(socket);
  const vistos = [];
  for (const nombre of [d.DOMINIOS_BROWSER_EVENT, d.API_CONSUMOS_BROWSER_EVENT, d.FORMULARIO_BLOQUEO_BROWSER_EVENT]) {
    window.addEventListener(nombre, (e) => vistos.push([nombre, e.detail?.scopes?.[0] ?? e.detail?.accion ?? null]));
  }
  emitir('dominios:invalidados', { scopes: ['dominios'] });
  emitir('api-consumos:invalidados', { scopes: ['api-consumos'] });
  emitir('formulario-bloqueo-actualizado', { accion: 'LIBERAR' });
  assert.deepEqual(vistos, [
    ['mabs:dominios-invalidados', 'dominios'], ['mabs:api-consumos-invalidados', 'api-consumos'], ['mabs:formulario-bloqueo-actualizado', 'LIBERAR'],
  ]);
  emitir('connect'); emitir('connect'); // la segunda es una reconexion
  assert.ok(vistos.some(([n, a]) => n === 'mabs:formulario-bloqueo-actualizado' && a === 'RECONNECT'));
  delete globalThis.window;
});
