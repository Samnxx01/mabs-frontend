import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';
const diferida = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
const config = cargarTsPuro(new URL('../src/app/config/admin/tenantCorporativoEndpoints.ts', import.meta.url));
const formulario = cargarTsPuro(new URL('../src/app/services/admin/tenantCorporativoFormulario.ts', import.meta.url));
function corporativo(services = {}) {
  const avisos = [];
  const defaults = Object.fromEntries(['getCorporativoListarCatalogoTenantCorporativo', 'getCreacionUsuTenantGlobalSelects', 'getPermisosCorporativoListarNvlGlobal', 'getPermisosCorporativoListarNvlCorporativo', 'getCorporativoListarRolesTenantCorporativo', 'getConfiguracionListarCoporativoPerfilPublico', 'getConfigPermisosCorporativoListarTenant'].map(n => [n, async () => ({ data: [] })]));
  const h = montarHookPuro(new URL('../src/app/hooks/useTenantCorporativo.ts', import.meta.url), 'useTenantCorporativo', {}, {
    '@/app/config/admin/tenantCorporativoEndpoints': config,
    '@/app/services/admin/tenantCorporativoFormulario': formulario,
    '@/app/services/admin/tenantCorporativoService': { ...defaults, ...services },
    'react-toastify': { toast: Object.fromEntries(['success', 'error', 'info'].map(k => [k, m => avisos.push([k, m])])) },
  });
  return { ...h, avisos };
}
test('consola corporativa: valida campos, codifica path y conserva conversion JSON y acciones', () => {
  const ep = { id: 'ep', path: '/api/:id', fields: [{ name: 'id', pathParam: true, required: true, label: 'Id' }, { name: 'accionesUsu' }, { name: 'datos', type: 'json' }] };
  const values = { id: 'x/y', accionesUsu: ' a, b ', datos: '[1,2]' };
  const result = formulario.construirPeticionTenantCorporativo(ep, (_, k) => values[k]);
  assert.equal(result.path, '/api/x%2Fy'); assert.deepEqual([...result.body.accionesUsu], ['a', 'b']); assert.deepEqual([...result.body.datos], [1, 2]);
  assert.throws(() => formulario.construirPeticionTenantCorporativo(ep, () => ''), /Completa/);
});
test('consola corporativa: no duplica ejecucion y limpiar invalida su respuesta pendiente', async () => {
  const p = diferida(); let calls = 0;
  const h = corporativo({ getApi: async () => { calls++; return p.promise; } });
  h.render(); await h.asentar(); const ep = config.ENDPOINTS.find(e => e.id === 'cargo-listar');
  h.render().setEndpointModal(ep); const e = h.render(); const work = e.handleRun(ep); await e.handleRun(ep);
  assert.equal(calls, 1); h.render().handleClean(ep.id); p.resolve({ ok: true }); await work;
  assert.equal(h.render().result[ep.id], ''); assert.equal(h.render().loading[ep.id], false); assert.equal(h.avisos.length, 0);
});
test('consola corporativa: cerrar invalida resultados y un fallo permite reintentar', async () => {
  let fail = true;
  const h = corporativo({ getApi: async () => { if (fail) throw new Error('fallo'); return { ok: true }; } });
  h.render(); await h.asentar(); const ep = config.ENDPOINTS.find(e => e.id === 'cargo-listar'); h.render().setEndpointModal(ep);
  await h.render().handleRun(ep); assert.equal(h.render().loading[ep.id], false);
  fail = false; await h.render().handleRun(ep); assert.match(h.render().result[ep.id], /true/);
  const anterior = h.render(); h.render().setEndpointModal(null); await anterior.handleRun(ep);
  assert.equal(h.avisos.filter(a => a[0] === 'success').length, 1);
});

test('consola corporativa: inicializar no se duplica y el catalogo previo no reemplaza el recargado', async () => {
  const antigua = diferida(); let reads = 0, writes = 0;
  const h = corporativo({
    getCorporativoListarCatalogoTenantCorporativo: () => ++reads === 2 ? antigua.promise : Promise.resolve({ data: reads === 3 ? [{ iud: 'nuevo' }] : [] }),
    postConfigPermisosCorporativoInicializarCatalogo: async () => { writes++; return { sembrados: ['nuevo'] }; },
  });
  h.render(); await h.asentar(); h.render().setEndpointModal(config.ENDPOINTS.find(e => e.id === 'perm-corporativo-guardar-catalogo')); await h.asentar();
  const e = h.render(), work = e.handleCatalogSeedDefaults(); await e.handleCatalogSeedDefaults(); await work;
  antigua.resolve({ data: [{ iud: 'viejo' }] }); await h.asentar();
  assert.equal(writes, 1); assert.equal(h.render().catalogItems[0].iud, 'nuevo'); assert.equal(h.render().catalogItemsLoaded, true);
});

function perfil(services = {}, props = {}) {
  const sincronizados = [], avisos = [];
  const h = montarHookPuro(new URL('../src/app/hooks/perfil/usePerfilDatos.ts', import.meta.url), 'usePerfilDatos', {
    user: { _id: 'a', nombre: 'A' }, habilitado: true, syncClientProfile: p => sincronizados.push(p), ...props,
  }, {
    '@/app/services/clientService': { getProfileShippingAddress: async () => ({ direccion: { nomenclatura: 'direccion' } }), saveProfileShippingAddress: async p => ({ direccion: { nomenclatura: p.direccion } }), ...services },
    '@/app/services/perfil/perfilService': { getPerfilSeguridadVisualizandoUsuario: async () => ({ ok: true, perfil: { _id: 'perfil' } }), getSeguridadRutasMisVistasMarco: async () => ({ data: [] }), ...services },
    '@/app/utils/mapPerfilClienteFromApi': { mapPerfilClienteFromApi: p => p },
    'react-toastify': { toast: Object.fromEntries(['error', 'success', 'warning'].map(k => [k, m => avisos.push([k, m])])) },
  });
  return { ...h, sincronizados, avisos };
}
test('perfil: cuenta anterior no repuebla datos ni sincroniza AuthProvider de la cuenta nueva', async () => {
  const a = diferida(), b = diferida(); let calls = 0;
  const h = perfil({ getPerfilSeguridadVisualizandoUsuario: () => ++calls === 1 ? a.promise : b.promise });
  h.render(); h.render({ user: { _id: 'b', nombre: 'B' } });
  b.resolve({ ok: true, perfil: { _id: 'nuevo' } }); await h.asentar();
  a.resolve({ ok: true, perfil: { _id: 'viejo' } }); await h.asentar();
  assert.equal(h.render().clientProfile._id, 'nuevo'); assert.deepEqual(h.sincronizados.map(p => p._id), ['nuevo']);
});
test('perfil: direccion guardada no es reemplazada por la lectura anterior; doble envio bloqueado', async () => {
  const read = diferida(), write = diferida(); let saves = 0;
  const h = perfil({ getProfileShippingAddress: () => read.promise, saveProfileShippingAddress: async () => { saves++; return write.promise; } });
  h.render(); await h.asentar(); h.render().direccionRef.current = { value: 'nueva' };
  const e = h.render(); const work = e.handleSaveAddress(); await e.handleSaveAddress();
  write.resolve({ direccion: { nomenclatura: 'nueva' } }); await work;
  read.resolve({ direccion: { nomenclatura: 'vieja' } }); await h.asentar();
  assert.equal(saves, 1); assert.equal(h.render().shippingAddress.nomenclatura, 'nueva');
});
test('perfil: cambiar cuenta oculta inmediatamente datos y callbacks retenidos no escriben', async () => {
  let writes = 0;
  const h = perfil({ saveProfileShippingAddress: async () => { writes++; return { direccion: {} }; } });
  h.render(); await h.asentar(); const previo = h.render(); previo.direccionRef.current = { value: 'direccion' };
  const nuevo = h.render({ user: { _id: 'b' } });
  assert.equal(nuevo.clientProfile, undefined); assert.equal(nuevo.shippingAddress, null);
  await previo.handleSaveAddress(); assert.equal(writes, 0);
});

test('foto: respuesta de otra cuenta se revoca y no se muestra; subir no se duplica', async () => {
  const vieja = diferida(), upload = diferida(); let reads = 0, writes = 0; const revocadas = [], avisos = [];
  const h = montarHookPuro(new URL('../src/app/hooks/perfil/useFotoPerfil.ts', import.meta.url), 'useFotoPerfil', { contextoKey: 'a', habilitado: true }, {
    '@/app/services/clientService': { getProfileImageBlobUrl: () => ++reads === 1 ? vieja.promise : Promise.resolve('blob:nuevo'), uploadProfileImage: async () => { writes++; return upload.promise; } },
    'react-toastify': { toast: { success: m => avisos.push(m), error: m => avisos.push(m) } },
  }, { URL: { createObjectURL: () => 'blob:preview', revokeObjectURL: v => revocadas.push(v) }, FormData: class { append() {} } });
  h.render(); h.render({ contextoKey: 'b' }); await h.asentar(); vieja.resolve('blob:viejo'); await h.asentar();
  assert.equal(h.render().profileImageBlobUrl, 'blob:nuevo'); assert.ok(revocadas.includes('blob:viejo'));
  h.render().handleFileSelect({ target: { files: [{}] } }); const e = h.render();
  const work = e.handleUploadImage(); await e.handleUploadImage(); assert.equal(writes, 1);
  h.render({ contextoKey: 'c' }); upload.resolve(); await work;
  assert.equal(avisos.length, 0); h.desmontar(); assert.ok(revocadas.includes('blob:nuevo'));
});

test('foto: fallo de subida conserva reintento con nuevo archivo y descartar seleccion no anuncia borrado del servidor', async () => {
  let count = 0; const avisos = [];
  const h = montarHookPuro(new URL('../src/app/hooks/perfil/useFotoPerfil.ts', import.meta.url), 'useFotoPerfil', { contextoKey: 'a', habilitado: true }, {
    '@/app/services/clientService': { getProfileImageBlobUrl: async () => null, uploadProfileImage: async () => { if (++count === 1) throw new Error('fallo'); } },
    'react-toastify': { toast: { success: m => avisos.push(m), error: m => avisos.push(m) } },
  }, { URL: { createObjectURL: () => 'blob:preview', revokeObjectURL() {} }, FormData: class { append() {} } });
  h.render(); await h.asentar();
  h.render().handleFileSelect({ target: { files: [{}] } }); await h.render().handleUploadImage();
  assert.equal(h.render().isUploading, false);
  h.render().handleFileSelect({ target: { files: [{}] } }); await h.render().handleUploadImage();
  assert.equal(count, 2); assert.ok(avisos.includes('Foto de perfil actualizada.'));
  h.render().handleDeletePhoto(); assert.equal(avisos.at(-1), 'Selección de foto descartada.');
});
