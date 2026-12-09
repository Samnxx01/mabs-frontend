import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';
const pureId = cargarTsPuro(new URL('../src/app/utils/entityPublicId.ts', import.meta.url));
const pure = cargarTsPuro(new URL('../src/app/services/gobernanza/moduloConfigFormulario.ts', import.meta.url), { '@/app/utils/entityPublicId': pureId });
const a = 'a'.repeat(24), b = 'b'.repeat(24);
const target = (slug = 'uno', sa = a) => ({ slug, section: 'permisos', rutaId: 'ruta-' + slug, registradoEnBd: true, filtrosVista: { tenantSuperAdminIds: [sa], tenantGlobalIds: [], usuarioIds: [] } });
const diferida = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
function montar(services = {}) {
  const avisos = [], refrescos = [], cambios = [];
  const h = montarHookPuro(new URL('../src/app/hooks/gobernanza/useGobernanzaModuloConfig.ts', import.meta.url), 'useGobernanzaModuloConfig', {
    refresh: async () => refrescos.push(true), buildPayload: (config, filtrosVista) => ({ ...config, filtrosVista }),
  }, {
    '@/app/services/gobernanza/moduloConfigFormulario': pure,
    '@/app/services/gobernanza/support/gobernanzaModuloAlcance': { tieneAlcancesParametrizados: f => Object.values(f).some(x => x.length) },
    'react-toastify': { toast: Object.fromEntries(['error', 'success', 'warning', 'info'].map(k => [k, msg => avisos.push([k, msg])])) },
    '@/app/services/gobernanza/support/gobernanzaModuloService': {
      fetchGobernanzaModuloConfigs: async () => ({ configs: [target()] }),
      fetchGobernanzaModuloFiltrosOpciones: async () => ({ tenantSuperAdmins: [], tenantGlobales: [], usuarios: [] }),
      upsertGobernanzaModulo: async p => cambios.push(p),
      desactivarGobernanzaModulo: async () => {}, sembrarGobernanzaModulosCatalogo: async () => ({}), sincronizarGobernanzaApiConsumo: async () => ({}),
      ...services,
    },
  });
  return { ...h, avisos, refrescos, cambios };
}

test('abrir autorizacion carga una sola vez la rama y separa ambos indicadores de carga', async () => {
  const base = diferida(); let ramas = 0;
  const h = montar({ fetchGobernanzaModuloFiltrosOpciones: id => id ? (ramas++, Promise.resolve({ tenantGlobales: [{ iud: 'tg', label: 'TG' }], usuarios: [] })) : base.promise });
  h.render().abrirAutorizar(target()); await h.asentar();
  assert.equal(ramas, 1); assert.equal(h.render().filtrosLoading, true);
  base.resolve({ tenantSuperAdmins: [{ iud: a, label: 'SA' }] }); await h.asentar();
  assert.equal(h.render().filtrosLoading, false); assert.equal(h.render().tenantGlobales[0].iud, 'tg');
});

test('abrir otro modulo descarta config y errores anteriores, cerrar invalida todas las lecturas', async () => {
  const vieja = diferida(); let llamadas = 0;
  const h = montar({ fetchGobernanzaModuloConfigs: () => ++llamadas === 1 ? vieja.promise : Promise.resolve({ configs: [target('dos', b)] }) });
  h.render().abrirAutorizar(target()); h.render().abrirAutorizar(target('dos', b)); await h.asentar();
  vieja.resolve({ configs: [target()] }); await h.asentar();
  assert.equal(h.render().dialogConfig.slug, 'dos'); assert.equal(h.render().dialogSlug, 'dos');
  const tarde = diferida(); const otro = montar({ fetchGobernanzaModuloConfigs: () => tarde.promise });
  otro.render().abrirAutorizar(target()); otro.render().setDialogOpen(false); tarde.reject(new Error('viejo')); await otro.asentar();
  assert.equal(otro.render().dialogConfigError, null); assert.equal(otro.render().cargandoDialogConfig, false);
});

test('cambiar SA descarta ramas anteriores y desmarcar el ultimo limpia las opciones', async () => {
  const vieja = diferida(), nueva = diferida();
  const h = montar({ fetchGobernanzaModuloFiltrosOpciones: id => !id ? Promise.resolve({}) : id === a ? vieja.promise : nueva.promise });
  h.render().abrirAutorizar(target()); await h.asentar();
  h.render().toggleSa(a, false); h.render().toggleSa(b, true); await h.asentar();
  nueva.resolve({ tenantGlobales: [{ iud: 'nuevo', label: 'N' }], usuarios: [] }); await h.asentar();
  vieja.resolve({ tenantGlobales: [{ iud: 'viejo', label: 'V' }], usuarios: [] }); await h.asentar();
  assert.equal(h.render().tenantGlobales[0].iud, 'nuevo');
  h.render().toggleSa(b, false); await h.asentar();
  assert.equal(h.render().tenantGlobales.length, 0); assert.equal(h.render().filtrosLoading, false);
});

test('guardar bloquea dobles clics, conserva payload y libera bloqueo tras fallo para reintentar', async () => {
  const pending = diferida(); let count = 0; const bodies = [];
  const h = montar({ upsertGobernanzaModulo: async p => { bodies.push(p); if (++count === 1) return pending.promise; } });
  h.render().abrirAutorizar(target()); await h.asentar();
  let estado = h.render(); const work = estado.guardarAutorizacion(); await estado.guardarAutorizacion();
  assert.equal(count, 1); pending.reject(new Error('fallo')); await work;
  assert.equal(h.render().dialogOpen, true); assert.equal(h.render().busySlug, null);
  await h.render().guardarAutorizacion();
  assert.equal(count, 2); assert.deepEqual([...bodies[1].filtrosVista.tenantSuperAdminIds], [a]);
  assert.equal(h.refrescos.length, 1); assert.equal(h.render().dialogOpen, false);
});

test('guardar un modulo anterior no cierra ni refresca el dialogo nuevo', async () => {
  const pendiente = diferida();
  const h = montar({ upsertGobernanzaModulo: () => pendiente.promise, fetchGobernanzaModuloConfigs: async () => ({ configs: [target(), target('dos', b)] }) });
  h.render().abrirAutorizar(target()); await h.asentar(); const work = h.render().guardarAutorizacion();
  h.render().abrirAutorizar(target('dos', b)); await h.asentar(); pendiente.resolve(); await work;
  assert.equal(h.render().dialogOpen, true); assert.equal(h.render().dialogSlug, 'dos'); assert.equal(h.refrescos.length, 0);
});

test('mutaciones globales se serializan y no notifican tras desmontar', async () => {
  const p = diferida(); let borrados = 0, seeds = 0;
  const h = montar({ desactivarGobernanzaModulo: async () => { borrados++; return p.promise; }, sembrarGobernanzaModulosCatalogo: async () => { seeds++; return {}; } });
  const e = h.render(); const work = e.eliminarModulo(target()); await e.eliminarModulo(target()); await e.sembrarCatalogo();
  assert.equal(borrados, 1); assert.equal(seeds, 0); h.desmontar(); p.resolve(); await work;
  assert.equal(h.refrescos.length, 0); assert.equal(h.avisos.length, 0);
});
