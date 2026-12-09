import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';

const util = cargarTsPuro(new URL('../src/app/utils/politicaBypass.ts', import.meta.url));
const urlPanel = new URL('../src/app/hooks/usePoliticaBypassPanel.ts', import.meta.url);
const urlRoles = new URL('../src/app/hooks/usePoliticaBypassRoles.ts', import.meta.url);
const cat = (dominio = 'RUTAS') => ({ dominios: [{ dominio, alcances: [] }, { dominio: 'OTRO', alcances: [] }], alcances: [] });
const diferida = () => {
  let resolve, reject;
  const promise = new Promise((ok, fallo) => { resolve = ok; reject = fallo; });
  return { promise, resolve, reject };
};
function panel(servicios) {
  return montarHookPuro(urlPanel, 'usePoliticaBypassPanel', {}, {
    '@/app/services/politicaBypassService': servicios,
    '@/app/realtime/useGobernanzaRealtime': { useGobernanzaRealtime: () => {} },
    '@/app/utils/esDios': { esRolDiosExacto: rol => rol === 'DIOS' },
    '@/app/utils/politicaBypass': util,
  });
}

test('cambiar pestaña no recarga catálogo/sesión; cambiar filtros sí lo hace', async () => {
  let catalogos = 0, sesiones = 0;
  const h = panel({ fetchPoliticaBypassCatalogo: async () => { catalogos++; return cat(); },
    fetchPoliticaBypassSesion: async () => { sesiones++; return { rol: 'DIOS' }; },
    fetchPoliticaBypassFiltrosOpciones: async () => ({}),
  });
  h.render(); let estado = await h.asentar();
  assert.equal(catalogos, 1); assert.equal(sesiones, 1);
  estado.setDominioActivo('OTRO');
  estado = await h.asentar();
  assert.equal(estado.dominioActivo, 'OTRO');
  assert.equal(catalogos, 1); assert.equal(sesiones, 1);
  estado.setFilterTenantSA('sa');
  await h.asentar();
  assert.equal(catalogos, 2);
});

test('cargas anteriores y callbacks de otro filtro no reemplazan el contexto actual', async () => {
  const catalogos = [diferida(), diferida()], filtros = [diferida(), diferida()];
  let n = 0, f = 0;
  const h = panel({ fetchPoliticaBypassCatalogo: () => catalogos[n++].promise,
    fetchPoliticaBypassSesion: async () => ({ rol: 'DIOS' }),
    fetchPoliticaBypassFiltrosOpciones: () => filtros[f++].promise,
  });
  let estado = h.render();
  const recargaAnterior = estado.cargar;
  estado.setFilterTenantSA('nuevo'); h.render();
  catalogos[1].resolve(cat('NUEVO')); filtros[1].resolve({ usuarios: [{ id: 'nuevo' }] });
  estado = await h.asentar();
  catalogos[0].resolve(cat('VIEJO')); filtros[0].resolve({ usuarios: [{ id: 'viejo' }] });
  estado = await h.asentar();
  await recargaAnterior();
  assert.equal(n, 2);
  assert.equal(estado.catalogo.dominios[0].dominio, 'NUEVO');
  assert.equal(estado.filtrosOpciones.usuarios[0].id, 'nuevo');
  assert.equal(estado.loading, false);
});

test('fallo de refresco silencioso conserva catálogo y no muestra error', async () => {
  let fallo = false;
  const h = panel({ fetchPoliticaBypassCatalogo: async () => { if (fallo) throw new Error('fallo'); return cat(); },
    fetchPoliticaBypassSesion: async () => ({ rol: 'DIOS' }), fetchPoliticaBypassFiltrosOpciones: async () => ({}),
  });
  h.render(); const anterior = await h.asentar();
  fallo = true; await anterior.cargar(true);
  const actual = h.render();
  assert.equal(actual.catalogo, anterior.catalogo);
  assert.equal(actual.error, null);
});

test('desmontar evita peticiones desde un callback de recarga retenido', async () => {
  let llamadas = 0;
  const h = panel({ fetchPoliticaBypassCatalogo: async () => { llamadas++; return cat(); },
    fetchPoliticaBypassSesion: async () => ({ rol: 'DIOS' }), fetchPoliticaBypassFiltrosOpciones: async () => ({}),
  });
  h.render(); const estado = await h.asentar(); h.desmontar();
  await estado.cargar();
  assert.equal(llamadas, 1);
});

test('editor resetea borrador al cambiar scope, evita doble envío y descarta callback del scope anterior', async () => {
  const peticion = diferida();
  const llamadas = [], avisos = [];
  let callbacks = 0;
  const props = { alcance: 'RUTAS', roles: ['DIOS'], scope: { tenantGlobalId: 'tg1' }, onSaved: () => callbacks++ };
  const h = montarHookPuro(urlRoles, 'usePoliticaBypassRoles', props, {
    '@/app/services/politicaBypassService': { actualizarPoliticaBypassRoles: async (...args) => { llamadas.push(args); return peticion.promise; } },
    'react-toastify': { toast: { success: msg => avisos.push(msg), error: msg => avisos.push(msg) } },
  });
  h.render(); h.render().setDraft(' dios; auditor ');
  const estado = h.render(); const guardado = estado.guardar();
  await estado.guardar();
  assert.equal(llamadas.length, 1);
  assert.deepEqual([...llamadas[0][1]], ['DIOS', 'AUDITOR']);
  assert.equal(llamadas[0][2].tenantGlobalId, 'tg1');
  h.render({ scope: { tenantGlobalId: 'tg2' } });
  assert.equal(h.render().draft, 'DIOS');
  peticion.resolve(); await guardado;
  assert.equal(callbacks, 0); assert.deepEqual(avisos, []);
  assert.equal(h.render().saving, false);
});

test('editor conserva callback tras éxito y permite reintentar sin perder borrador tras error', async () => {
  let falla = true, callbacks = 0;
  const avisos = [];
  const h = montarHookPuro(urlRoles, 'usePoliticaBypassRoles', {
    alcance: 'RUTAS', roles: ['DIOS'], scope: {}, onSaved: () => callbacks++,
  }, {
    '@/app/services/politicaBypassService': { actualizarPoliticaBypassRoles: async () => { if (falla) throw new Error('fallo'); } },
    'react-toastify': { toast: { success: () => avisos.push('success'), error: () => avisos.push('error') } },
  });
  h.render(); h.render().setDraft('DIOS, AUDITOR');
  await h.render().guardar();
  assert.equal(h.render().draft, 'DIOS, AUDITOR');
  assert.equal(h.render().saving, false);
  assert.equal(callbacks, 0);
  falla = false;
  await h.render().guardar();
  assert.equal(callbacks, 1);
  assert.deepEqual(avisos, ['error', 'success']);
});
