// Hook/payload/mapa reales con inputs, React y transporte simulados; no abre navegador ni conexiones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro, montarHookPuro } from './helpers/montarHookPuro.mjs';
await import('./helpers/activarSandboxServicios.mjs');
const { guardarPerfilCliente, API_BASE_URL } = await import('../src/app/services/perfil/perfilClienteFormService.ts');
const tipos = cargarTsPuro(new URL('../src/app/types/perfil/perfilCliente.ts', import.meta.url));
const formulario = cargarTsPuro(new URL('../src/app/services/perfil/perfilClienteFormulario.ts', import.meta.url));
const mapper = cargarTsPuro(new URL('../src/app/utils/mapPerfilClienteFromApi.ts', import.meta.url));
const diferida = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; }); return { promise, resolve, reject }; };
const perfil = { _id: 'perfil-a', nombre_cliente: 'Nombre', apellido: 'Apellido', tipoDeIntendidad: 'doc', documentoIntentidad: 123, telefono: 555, fecha_nacimiento: '2000-01-02', genero: 'genero', nacionalidad: 'nac', prefijo: 'prefijo', paisId: '1', departamentoId: '1', ciudadId: 'ciudad-a' };
function fixture({ profile = perfil, service = {} } = {}) {
  const reads = [], writes = [], updates = [], avisos = [];
  const defaults = {
    getPerfilSeguridadTipoDocumentos: async () => ({ ok: true, tipos: [{ iud: 'doc', nombreDocumento: 'CC' }] }),
    getPerfilSeguridadListarTipoGenero: async () => ({ ok: true, generos: [{ iud: 'genero' }] }),
    getPerfilSeguridadListarTipoNacionalidad: async () => ({ ok: true, nacionalidades: [{ iud: 'nac', naciondalidadss: 'Colombiana' }] }),
    getPerfilSeguridadListarTipoPrefijo: async () => ({ ok: true, prefijos: [{ iud: 'prefijo' }] }),
    getSeguridadListarPaisesDepartamentosCiudades: async () => ({ ok: true, pais: { Id: '1' }, departamentos: [{ departamentoId: '1', ciudades: [{ ciudadId: 'ciudad-a', nombre_ciudad: 'Ciudad' }] }] }),
  };
  const services = Object.fromEntries(Object.entries(defaults).map(([name, fn]) => [name, (...args) => { reads.push(name); return (service[name] || fn)(...args); }]));
  const h = montarHookPuro(new URL('../src/app/hooks/perfil/usePerfilClienteForm.ts', import.meta.url), 'usePerfilClienteForm', {
    profile, token: 'jwt-a', scopeKey: 'propietario-a', onProfileUpdate: value => updates.push(value),
  }, {
    '@/app/services/perfil/perfilClienteFormService': { API_BASE_URL: '/api', ...services, guardarPerfilCliente: async (crear, payload) => {
      const args = [crear ? '/api/perfil/seguridad/usuario' : '/api/perfil/seguridad/actualizar/PerfilUsuario', crear, payload];
      writes.push(args); return service.getApi ? service.getApi(...args) : { ok: true, perfil: { ...perfil, nombre_cliente: payload.nombre_cliente } };
    } },
    '@/app/services/perfil/perfilClienteFormulario': formulario, '@/app/types/perfil/perfilCliente': tipos, '@/app/utils/mapPerfilClienteFromApi': mapper,
    'react-toastify': { toast: Object.fromEntries(['success', 'error'].map(tipo => [tipo, msg => avisos.push([tipo, msg])])) },
  });
  const initial = h.render();
  const inputs = { nombreRef: 'nombre_cliente', apellidoRef: 'apellido', documentoRef: 'documentoIntentidad', telefonoRef: 'telefono', fechaNacimientoRef: 'fecha_nacimiento' };
  for (const [ref, campo] of Object.entries(inputs)) initial[ref].current = { value: String(profile?.[campo] ?? '') };
  return { ...h, reads, writes, updates, avisos };
}
test('cinco catalogos independientes se solicitan antes de resolver el primero; un fallo conserva los otros', async () => {
  const doc = diferida(), h = fixture({ service: { getPerfilSeguridadTipoDocumentos: () => doc.promise } });
  assert.equal(h.reads.length, 5); doc.reject(new Error('sin documentos')); await h.asentar();
  assert.equal(h.render().tiposDocumento.length, 0); assert.equal(h.render().generos.length, 1); assert.equal(h.render().paises.length, 1);
  assert.equal(h.avisos.length, 1); assert.equal(h.writes.length, 0);
});
test('doble guardado hace un solo PUT y los controles de cancelar/editar no interrumpen la operacion', async () => {
  const post = diferida(), h = fixture({ service: { getApi: () => post.promise } }); await h.asentar();
  h.render().handleEdit(); let view = h.render(); view.nombreRef.current.value = 'Nuevo';
  const work = view.handleSave(); await view.handleSave(); view.handleCancel(); assert.equal(h.render().saving, true); assert.equal(h.render().isEditing, true);
  assert.equal(h.writes.length, 1); assert.equal(h.writes[0][0], '/api/perfil/seguridad/actualizar/PerfilUsuario'); assert.equal(h.writes[0][1], false);
  assert.equal(h.writes[0][2].nombre_cliente, 'Nuevo');
  post.resolve({ ok: true, perfil: { ...perfil, nombre_cliente: 'Nuevo' } }); await work;
  assert.equal(h.updates.length, 1); assert.equal(h.updates[0]._id, 'perfil-a'); assert.equal(h.render().isEditing, false); assert.equal(h.render().saving, false);
});
test('fallo de guardar conserva borrador/edicion y libera el lock para reintentar', async () => {
  let fail = true; const h = fixture({ service: { getApi: async () => { if (fail) throw new Error('Error simulado'); return { ok: true, perfil }; } } });
  await h.asentar(); h.render().handleEdit(); h.render().nombreRef.current.value = 'Borrador';
  await h.render().handleSave(); assert.equal(h.render().isEditing, true); assert.equal(h.render().nombreRef.current.value, 'Borrador'); assert.equal(h.render().saving, false);
  fail = false; await h.render().handleSave(); assert.equal(h.writes.length, 2); assert.equal(h.updates.length, 1);
});
test('refresco de perfil o catalogo tardio no pisa borrador ni cierra edicion; cancelar restaura selects e inputs', async () => {
  const doc = diferida(), h = fixture({ service: { getPerfilSeguridadTipoDocumentos: () => doc.promise } });
  h.render().handleEdit(); h.render().nombreRef.current.value = 'Borrador'; h.render().setSelectedGenero('otro-genero');
  h.render({ profile: { ...perfil, nombre_cliente: 'Servidor nuevo' } }); doc.resolve({ ok: true, tipos: [{ iud: 'doc' }] }); await h.asentar();
  assert.equal(h.render().isEditing, true); assert.equal(h.render().nombreRef.current.value, 'Borrador'); assert.equal(h.render().selectedGenero, 'otro-genero');
  h.render().handleCancel(); assert.equal(h.render().nombreRef.current.value, 'Servidor nuevo'); assert.equal(h.render().selectedGenero, perfil.genero);
});
test('rotar JWT de la misma identidad no vuelve a solicitar cinco catalogos ni descarta borrador', async () => {
  const h = fixture(); await h.asentar(); h.render().handleEdit(); h.render().nombreRef.current.value = 'Conservar';
  h.render({ token: 'jwt-renovado' }); await h.asentar(); assert.equal(h.reads.length, 5); assert.equal(h.render().isEditing, true); assert.equal(h.render().nombreRef.current.value, 'Conservar');
});
test('respuestas de catalogos de otro propietario se descartan junto con errores tardios', async () => {
  const old = diferida(); let count = 0;
  const h = fixture({ service: { getPerfilSeguridadTipoDocumentos: () => ++count === 1 ? old.promise : Promise.resolve({ ok: true, tipos: [{ iud: 'nuevo' }] }) } });
  h.render({ scopeKey: 'propietario-b', profile: { ...perfil, _id: 'perfil-b' } }); await h.asentar(); old.reject(new Error('viejo')); await h.asentar();
  assert.equal(h.render().tiposDocumento[0].iud, 'nuevo'); assert.equal(h.avisos.length, 0); assert.equal(h.reads.length, 10);
});
test('guardado pendiente de otra identidad no llama callback ni notifica y callbacks retenidos no escriben', async () => {
  const post = diferida(), h = fixture({ service: { getApi: () => post.promise } }); await h.asentar(); h.render().handleEdit();
  const anterior = h.render(), work = anterior.handleSave(); h.render({ scopeKey: 'propietario-b', profile: { ...perfil, _id: 'perfil-b' } });
  post.resolve({ ok: true, perfil }); await work; await anterior.handleSave();
  assert.equal(h.updates.length, 0); assert.equal(h.avisos.length, 0); assert.equal(h.writes.length, 1);
});
test('desmontaje impide callback/toast de escritura o catalogo fallido tardios', async () => {
  const post = diferida(), h = fixture({ service: { getApi: () => post.promise } }); await h.asentar(); h.render().handleEdit();
  const p = h.render().handleSave(); h.desmontar(); post.reject(new Error('tardio')); await p; assert.equal(h.avisos.length, 0); assert.equal(h.updates.length, 0);
  const doc = diferida(), otro = fixture({ service: { getPerfilSeguridadTipoDocumentos: () => doc.promise } }); otro.desmontar(); doc.reject(new Error('tardio')); await otro.asentar(); assert.equal(otro.avisos.length, 0);
});
test('ciudad vaciada y inputs vacios llegan como vacios; departamento desconocido no conserva ciudades anteriores', async () => {
  const h = fixture(); await h.asentar(); h.render().handleEdit(); let v = h.render();
  v.nombreRef.current.value = ''; v.telefonoRef.current.value = ''; v.setSelectedDepartamento('desconocido'); v.setSelectedCiudad('');
  assert.equal(h.render().ciudades.length, 0); await h.render().handleSave();
  assert.equal(h.writes[0][2].nombre_cliente, ''); assert.equal(h.writes[0][2].telefono, ''); assert.equal(h.writes[0][2].ciudadId, '');
});
test('crear perfil envia POST una sola vez y conserva el identificador devuelto por la API', async () => {
  const h = fixture({ profile: null }); await h.asentar(); assert.equal(h.render().isEditing, true);
  h.render().nombreRef.current.value = 'Nuevo perfil'; await h.render().handleSave();
  assert.equal(h.writes[0][0], '/api/perfil/seguridad/usuario'); assert.equal(h.writes[0][1], true); assert.equal(h.updates[0]._id, 'perfil-a');
});
test('modo lectura o carga del perfil no permite guardar ni abrir edicion con callbacks', async () => {
  const h = fixture(); await h.asentar(); await h.render().handleSave(); assert.equal(h.writes.length, 0);
  h.render({ profileLoading: true }).handleEdit(); await h.render().handleSave(); assert.equal(h.writes.length, 0);
});
test('Service real conserva POST/PUT, URL y payload al delegar el formulario', async () => {
  globalThis.__calls = []; globalThis.__resp = { ok: true };
  const payload = { nombre_cliente: 'Persona' };
  await guardarPerfilCliente(true, payload); await guardarPerfilCliente(false, payload);
  assert.deepEqual(globalThis.__calls.map(x => [x.fn, x.a[0], x.a[1].method, x.a[1].body]), [
    ['apiFetch', `${API_BASE_URL}/perfil/seguridad/usuario`, 'POST', payload],
    ['apiFetch', `${API_BASE_URL}/perfil/seguridad/actualizar/PerfilUsuario`, 'PUT', payload],
  ]);
  delete globalThis.__resp; delete globalThis.__calls;
});
