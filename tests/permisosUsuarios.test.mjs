// Edición de usuarios bajo los permisos del backend (solo viaja lo cambiado, el rol propio no se ofrece, se muestra
// el motivo del 403) y vínculo automático de APIs sin sesión o con 401/403. Todo con dobles, sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosSimulados, cargar, espia, montar } from './helpers/montarConReact.mjs';

const nada = () => {};
const evento = () => ({ preventDefault() {} });
const plano = (x) => JSON.parse(JSON.stringify(x));
const SESION = { _id: 'u-yo', correo: 'yo@x.co', rol: 'ADMIN' };
const auth = { '@/app/providers/AuthProvider': { useAuth: () => ({ user: SESION }) } };
const rechazo = () => Promise.reject(new Error('[403] No puedes asignar ese rol.'));
const comunes = (avisos) => ({
  ...avisos.modulos, ...auth,
  '@/app/hooks/useBloqueoFormulario': { useBloqueoFormulario: () => ({ soloLectura: false }) },
});

test('cuentaPropia: reconoce por id o correo, envía solo cambios y limpia el prefijo del motivo', () => {
  const r = cargar('src/app/services/acceso/cuentaPropia.ts');
  assert.equal(r.esCuentaPropia(SESION, { iud: 'u-yo' }), true);
  assert.equal(r.esCuentaPropia(SESION, { iud: 'otro-formato', correo: ' YO@x.co ' }), true);
  assert.equal(r.esCuentaPropia(SESION, { _id: 'u-otro', correo: 'b@x.co' }), false);
  assert.equal(r.esCuentaPropia(null, {}), false);
  assert.deepEqual(plano(r.camposCambiados({ correo: 'a', rol: 'B', password: '' }, { correo: 'a', rol: 'A' })), { rol: 'B' });
  assert.equal(r.motivoDelError(new Error('[403] Sin permiso.'), 'x'), 'Sin permiso.');
  assert.equal(r.motivoDelError(null, 'x'), 'x');
});

test('useUserEditForm: en la propia cuenta no viaja el rol y el 403 muestra el msg sin cerrar', async () => {
  const avisos = avisosSimulados();
  const { useUserEditForm } = cargar('src/app/presentation/components/admin/hooks/useUserEditForm.ts', comunes(avisos));
  const onSave = espia(rechazo);
  const onClose = espia();
  const h = await montar(useUserEditForm, { open: true, user: SESION, onSave, onClose });
  assert.equal(h.actual.rolBloqueado, true);
  await h.actuar(() => h.actual.handleSelectChange('CLIENTE'));
  await h.actuar(() => h.actual.handleChange({ target: { name: 'correo', value: 'nuevo@x.co' } }));
  const original = console.error;
  console.error = nada;
  try { await h.actuar(() => h.actual.handleSubmit(evento())); } finally { console.error = original; }
  assert.deepEqual(plano(onSave.llamadas), [[{ correo: 'nuevo@x.co' }]]);
  assert.deepEqual(avisos.lista, [['error', 'No puedes asignar ese rol.']]);
  assert.equal(onClose.llamadas.length, 0);
});

test('useUserEditForm: sin nombre de rol no se asigna ninguno salvo que se elija', async () => {
  const avisos = avisosSimulados();
  const { useUserEditForm } = cargar('src/app/presentation/components/admin/hooks/useUserEditForm.ts', comunes(avisos));
  const onSave = espia(async () => {});
  const h = await montar(useUserEditForm, { open: true, user: { _id: 'u-tg', correo: 'tg@x.co', rol: null }, onSave, onClose: nada });
  await h.actuar(() => h.actual.handleChange({ target: { name: 'correo', value: 'tg2@x.co' } }));
  await h.actuar(() => h.actual.handleSubmit(evento()));
  await h.actuar(() => h.actual.handleSelectChange('CLIENTE'));
  await h.actuar(() => h.actual.handleSubmit(evento()));
  assert.deepEqual(plano(onSave.llamadas), [[{ correo: 'tg2@x.co' }], [{ correo: 'tg2@x.co', rol: 'CLIENTE' }]]);
});

test('useRolCorporativoEdit: el rol propio se descarta y un rechazo deja el diálogo abierto', async () => {
  const avisos = avisosSimulados();
  const { useRolCorporativoEdit } = cargar('src/app/presentation/components/admin/usuarios-tenant/hooks/useRolCorporativoEdit.ts', {
    ...comunes(avisos),
    '@/app/services/rolesTenantService': { listarRolesCorporativos: async () => [] },
  });
  const onSave = espia(rechazo);
  const onClose = espia();
  const h = await montar(useRolCorporativoEdit, { open: true, usuario: SESION, onSave, onClose });
  await h.actuar(() => h.actual.cambiarRol('OTRO'));
  await h.actuar(() => h.actual.handleSubmit(evento()));
  assert.equal(onSave.llamadas.length, 0, 'solo cambiaba el rol propio');
  await h.actuar(() => h.actual.cambiarPassword('secreta1'));
  await h.actuar(() => h.actual.handleSubmit(evento()));
  assert.deepEqual(plano(onSave.llamadas), [['u-yo', { password: 'secreta1' }]]);
  assert.equal(onClose.llamadas.length, 0);
});

test('useRolGlobalEditModal: en la propia cuenta no viajan rol ni tenant', async () => {
  const avisos = avisosSimulados();
  const { useRolGlobalEditModal } = cargar('src/app/hooks/useRolGlobalEditModal.ts', {
    ...comunes(avisos),
    '@/app/services/rolesTenantService': { listarRolesAdmin: async () => [], listarRolesGlobalesTenantGlobalActivos: async () => [] },
    '@/app/services/tenantUsuariosService': {
      getTenantsSuperAdmin: async () => ({ tenants: [] }), getJerarquiaUsuarios: async () => ({ usuariosPorNivel: {} }),
    },
  });
  const onSave = espia(async () => {});
  const h = await montar(useRolGlobalEditModal, {
    open: true, scope: 'SUPER_ADMIN', onSave, onClose: nada,
    usuario: { ...SESION, nivel: 'SA', tenantSuperAdminId: 'sa' },
  });
  await h.asentar();
  await h.actuar(() => h.actual.setForm((f) => ({ ...f, rol: 'DIOS', password: 'secreta1' })));
  await h.actuar(() => h.actual.handleSubmit(evento()));
  assert.deepEqual(plano(onSave.llamadas), [['u-yo', { password: 'secreta1' }]]);
});

function gestionRutas(put) {
  const avisos = avisosSimulados();
  const { useGestionRutasUsuarios } = cargar('src/app/presentation/pages/admin/hooks/useGestionRutasUsuarios.ts', {
    ...avisos.modulos, ...auth,
    '@/app/services/tenantUsuariosService': { getJerarquiaUsuarios: async () => ({}) },
    '@/app/services/admin/gestionRutasService': { putSeguridadPruebasActualizarRegistro: put },
    '@/app/presentation/utils/jerarquiaUsuariosFlatten': { buildJerarquiaUsuariosListaParaModal: () => ({ meta: { total: 0 } }) },
    '@/app/presentation/utils/gestionRutasOrganigramaTree': { contarUsuariosPoolJerarquia: () => 0 },
  });
  return { avisos, montar: () => montar(() => useGestionRutasUsuarios(), {}) };
}

test('useGestionRutasUsuarios: envía solo lo cambiado, nunca el rol propio y muestra el 403', async () => {
  const put = espia(rechazo);
  const caso = gestionRutas(put);
  const h = await caso.montar();
  await h.actuar(() => h.actual.openEditUser({ _id: 'u-2', correo: 'b@x.co', rol: 'CLIENTE' }));
  await h.actuar(() => h.actual.setUserEditForm((p) => ({ ...p, password: 'secreta1' })));
  await h.actuar(() => h.actual.handleSaveUser());
  assert.deepEqual(plano(put.llamadas.at(-1)), ['u-2', { password: 'secreta1' }]);
  assert.deepEqual(caso.avisos.lista.at(-1), ['error', '[403] No puedes asignar ese rol.']);

  await h.actuar(() => h.actual.openEditUser(SESION));
  assert.equal(h.actual.userEditForm.rolBloqueado, true);
  await h.actuar(() => h.actual.setUserEditForm((p) => ({ ...p, rol: 'DIOS' })));
  await h.actuar(() => h.actual.handleSaveUser());
  assert.equal(put.llamadas.length, 1, 'sin cambios permitidos no se llama');
});

test('useUserFormModal: el rechazo del alta muestra el msg y no cierra', async () => {
  const avisos = avisosSimulados();
  const { useUserFormModal } = cargar('src/app/presentation/components/admin/hooks/useUserFormModal.ts', avisos.modulos);
  const onClose = espia();
  const h = await montar(useUserFormModal, { open: true, onSubmit: rechazo, onClose });
  await h.actuar(() => h.actual.handleChange({ target: { name: 'correo', value: 'n@x.co' } }));
  await h.actuar(() => h.actual.handleChange({ target: { name: 'password', value: 'secreta1' } }));
  const original = console.error;
  console.error = nada;
  try { await h.actuar(() => h.actual.handleSubmit(evento())); } finally { console.error = original; }
  assert.deepEqual(avisos.lista, [['error', 'No puedes asignar ese rol.']]);
  assert.equal(onClose.llamadas.length, 0);
});

async function sincronizador({ sesion, respuesta }) {
  const almacen = new Map();
  const sincronizarVista = espia(respuesta);
  let grabar = nada;
  const escuchas = new Map();
  const avisos = avisosSimulados();
  const { useSincronizacionEndpointsVista } = cargar('src/app/hooks/useSincronizacionEndpointsVista.ts', {
    ...avisos.modulos,
    'react-router-dom': { useLocation: () => ({ pathname: '/admin/x' }) },
    '@/app/services/autoVinculoEstado': { autoVinculoHabilitado: () => true, suscribirEstadoAutoVinculo: () => nada },
    '@/app/services/sesionService': { haySesion: () => sesion },
    '@/app/services/grabadoraEndpoints': {
      getComponenteActual: () => 'X', getVistaConsumidoraActual: () => '/admin/x', obtenerGrabados: () => [],
      suscribirGrabacion: (fn) => { grabar = fn; return nada; }, suscribirConsumidor: () => nada,
    },
    '@/app/services/manifiestoEndpoints': { obtenerEndpointsEstaticos: async () => [{ method: 'GET', path: '/api/a' }] },
    '@/app/services/vinculacionesAutomaticasService': { default: { sincronizarVista } },
  }, {
    sessionStorage: { getItem: (k) => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, v) },
    window: { addEventListener: (t, f) => escuchas.set(t, f), removeEventListener: nada },
    // La espera de calma corre de inmediato para no depender de relojes en la prueba.
    setTimeout: (fn) => setImmediate(fn), clearTimeout: (id) => clearImmediate(id),
  });
  const h = await montar(() => useSincronizacionEndpointsVista(), {});
  const disparar = async () => { await h.actuar(() => grabar('/admin/x')); await h.asentar(); await h.asentar(); };
  await disparar();
  return { sincronizarVista, disparar, avisos };
}

test('vínculo automático: sin sesión no llama', async () => {
  const caso = await sincronizador({ sesion: false, respuesta: async () => ({ detalle: [] }) });
  await caso.disparar();
  assert.equal(caso.sincronizarVista.llamadas.length, 0);
});

for (const status of [401, 403]) {
  test(`vínculo automático: tras un ${status} no insiste ni avisa`, async () => {
    const caso = await sincronizador({ sesion: true, respuesta: () => Promise.reject(new Error(`[${status}] No permitido`)) });
    await caso.disparar();
    await caso.disparar();
    assert.equal(caso.sincronizarVista.llamadas.length, 1);
    assert.deepEqual(caso.avisos.lista, []);
  });
}

test('vínculo automático: el servicio deja el token por defecto y un 401 no cierra la sesión', async () => {
  const apiFetch = espia(async () => ({ data: {} }));
  const servicio = cargar('src/app/services/vinculacionesAutomaticasService.ts', { '@/app/services/api': { apiFetch } }).default;
  await servicio.sincronizarVista('/admin/x', []);
  const [, opciones] = apiFetch.llamadas[0];
  assert.equal(opciones.useAuth, undefined);
  assert.equal(opciones.logoutOn401, false);
});
