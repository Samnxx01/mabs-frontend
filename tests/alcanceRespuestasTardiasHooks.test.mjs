// Cambio de alcance (cuenta, tenant o intento) con peticiones en vuelo: lo que llega tarde del alcance anterior no
// puede pisar al nuevo. Cubre los caminos que no tenían prueba: recargas en vivo del perfil y de la foto, jerarquía
// de usuarios, contexto de comisiones y términos de registro. React real; red simulada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosSimulados, cargar, diferida, espia, montar } from './helpers/montarConReact.mjs';

const nada = () => {};
/** Cola de peticiones pendientes; `cola[i]` corresponde a la llamada `i`. */
function peticiones() {
  const cola = [];
  const fn = espia(() => { const d = diferida(); cola.push(d); return d.promise; });
  return { fn, cola };
}
const cuenta = (id, tenant = 'sa') => ({ _id: id, nombre: id, auth: { tenantScope: { tenantSuperAdminId: tenant } } });

// ── usePerfilDatos: recargas en vivo ─────────────────────────────────────────
function perfil() {
  const lecturaPerfil = peticiones();
  const lecturaDireccion = peticiones();
  const sincronizar = espia();
  const { usePerfilDatos } = cargar('src/app/hooks/perfil/usePerfilDatos.ts', {
    ...avisosSimulados().modulos,
    '@/app/services/clientService': { getProfileShippingAddress: lecturaDireccion.fn, saveProfileShippingAddress: async () => ({}) },
    '@/app/services/perfil/perfilService': { getSeguridadRutasMisVistasMarco: async () => ({ data: [] }), getPerfilSeguridadVisualizandoUsuario: lecturaPerfil.fn },
    '@/app/utils/mapPerfilClienteFromApi': { mapPerfilClienteFromApi: (p) => p },
  });
  return { lecturaPerfil, lecturaDireccion, sincronizar, montar: (user) => montar(usePerfilDatos, { user, habilitado: true, syncClientProfile: sincronizar }) };
}
const conPerfil = (id) => ({ ok: true, perfil: { _id: `perfil-${id}`, nombre_cliente: id } });
const conDireccion = (texto) => ({ direccion: { nomenclatura: texto } });
/** Deja la cuenta `a` con perfil y dirección cargados y pasa a la cuenta `b` también cargada. */
async function cambiarDeCuentaConRecargaPendiente(recargar) {
  const caso = perfil();
  const h = await caso.montar(cuenta('a'));
  await h.actuar(() => caso.lecturaPerfil.cola[0].resolve(conPerfil('a')));
  await h.actuar(() => caso.lecturaDireccion.cola[0].resolve(conDireccion('Calle A')));
  assert.equal(h.actual.shippingAddress.nomenclatura, 'Calle A');
  await h.actuar(() => { void h.actual[recargar](); });
  return { caso, h };
}

test('usePerfilDatos: la recarga en vivo del perfil de la cuenta anterior no pisa la nueva ni sincroniza la sesión', async () => {
  const { caso, h } = await cambiarDeCuentaConRecargaPendiente('refrescarPerfil');
  assert.equal(caso.lecturaPerfil.fn.llamadas.length, 2);
  await h.actualizar({ user: cuenta('b') });
  assert.equal(h.actual.clientProfile, undefined, 'al cambiar de cuenta se ocultan los datos anteriores');
  await h.actuar(() => caso.lecturaPerfil.cola[2].resolve(conPerfil('b')));
  await h.actuar(() => caso.lecturaPerfil.cola[1].resolve({ ok: true, perfil: { _id: 'perfil-a', nombre_cliente: 'a tarde' } }));
  assert.equal(h.actual.clientProfile.nombre_cliente, 'b');
  assert.deepEqual(caso.sincronizar.llamadas.map(([p]) => p.nombre_cliente), ['a', 'b']);
});

test('usePerfilDatos: la recarga en vivo de la dirección anterior no pisa la de la cuenta nueva', async () => {
  const { caso, h } = await cambiarDeCuentaConRecargaPendiente('refrescarDireccion');
  await h.actualizar({ user: cuenta('b') });
  assert.equal(h.actual.shippingAddress, null);
  await h.actuar(() => caso.lecturaPerfil.cola[1].resolve(conPerfil('b')));
  await h.actuar(() => caso.lecturaDireccion.cola[2].resolve(conDireccion('Calle B')));
  await h.actuar(() => caso.lecturaDireccion.cola[1].resolve(conDireccion('Calle A tarde')));
  assert.equal(h.actual.shippingAddress.nomenclatura, 'Calle B');
  assert.equal(h.actual.localUser.direccion, 'Calle B');
});

// ── useFotoPerfil: recarga en vivo ───────────────────────────────────────────
test('useFotoPerfil: la recarga en vivo pedida por la cuenta anterior se revoca y no se muestra', async () => {
  const foto = peticiones();
  const revocar = espia();
  const { useFotoPerfil } = cargar('src/app/hooks/perfil/useFotoPerfil.ts', {
    ...avisosSimulados().modulos,
    '@/app/services/clientService': { getProfileImageBlobUrl: foto.fn, uploadProfileImage: async () => {} },
  }, { URL: { revokeObjectURL: revocar, createObjectURL: () => 'blob:previa' } });
  const h = await montar(useFotoPerfil, { contextoKey: 'a', habilitado: true });
  assert.equal(h.commits[0].imageLoading, true);
  await h.actuar(() => foto.cola[0].resolve('blob:a'));
  assert.equal(h.actual.imageLoading, false);
  await h.actuar(() => { void h.actual.recargarFoto(); });
  const antes = h.commits.length;
  await h.actualizar({ contextoKey: 'b' });
  assert.equal(h.commits[antes].profileImageBlobUrl, null, 'no se pinta la foto de la otra cuenta');
  assert.equal(h.commits[antes].imageLoading, true);
  await h.actuar(() => foto.cola[2].resolve('blob:b'));
  await h.actuar(() => foto.cola[1].resolve('blob:a-tarde'));
  assert.equal(h.actual.profileImageBlobUrl, 'blob:b');
  assert.equal(h.actual.imageLoading, false);
  assert.ok(revocar.llamadas.some(([url]) => url === 'blob:a-tarde'), 'la URL descartada se libera');
});

// ── useTenantUsuarios ────────────────────────────────────────────────────────
function usuariosTenant() {
  const lecturas = peticiones();
  let sesion = { token: 'jwt', user: cuenta('a') };
  let avisoRealtime;
  const { useTenantUsuarios } = cargar('src/app/hooks/useTenantUsuarios.ts', {
    '@/app/providers/AuthProvider': { useAuth: () => sesion },
    '@/app/realtime/useGobernanzaRealtime': { useGobernanzaRealtime: (fn) => { avisoRealtime = fn; } },
    '@/app/hooks/acceso/useAltaUsuarioTenant': { useAltaUsuarioTenant: () => ({ ejecutar: nada, cargando: false, error: null }) },
    '@/app/services/tenantUsuariosService': { getJerarquiaUsuarios: lecturas.fn, invalidarCacheJerarquiaUsuarios: nada },
  });
  return {
    lecturas,
    montar: () => montar(() => useTenantUsuarios(), {}),
    async cambiarSesion(h, user) { sesion = { token: 'jwt', user }; await h.actualizar({ sesion: user }); },
    emitir: () => avisoRealtime({ scopes: ['jerarquiaUsuarios'] }),
  };
}

test('useTenantUsuarios: nace cargando, pide una sola vez y termina en false', async () => {
  const caso = usuariosTenant();
  const h = await caso.montar();
  assert.equal(h.commits[0].loadingJerarquia, true);
  await h.actuar(() => caso.lecturas.cola[0].resolve({ de: 'a' }));
  assert.equal(h.actual.loadingJerarquia, false);
  assert.equal(h.actual.jerarquia.de, 'a');
  assert.equal(caso.lecturas.fn.llamadas.length, 1);
});

test('useTenantUsuarios: el mismo usuario en otro tenant no recibe la jerarquía ni el error del anterior', async () => {
  const caso = usuariosTenant();
  const h = await caso.montar();
  await h.actuar(() => caso.lecturas.cola[0].resolve({ de: 'sa' }));
  await h.actuar(() => { void h.actual.refetch(); });
  await caso.cambiarSesion(h, cuenta('a', 'otro'));
  assert.equal(h.actual.jerarquia, null);
  assert.equal(h.actual.loadingJerarquia, true);
  await h.actuar(() => caso.lecturas.cola[1].reject(Object.assign(new Error('del anterior'), { status: 500 })));
  assert.equal(h.actual.errorJerarquia, null);
  assert.equal(h.actual.loadingJerarquia, true, 'el final de la lectura vieja no apaga la carga nueva');
  await h.actuar(() => caso.lecturas.cola[2].resolve({ de: 'otro' }));
  assert.equal(h.actual.jerarquia.de, 'otro');
});

test('useTenantUsuarios: volver al alcance inicial (a, b, a) no revive la respuesta de la primera visita', async () => {
  const caso = usuariosTenant();
  const h = await caso.montar();
  await caso.cambiarSesion(h, cuenta('b'));
  await caso.cambiarSesion(h, cuenta('a'));
  assert.equal(caso.lecturas.fn.llamadas.length, 3);
  await h.actuar(() => caso.lecturas.cola[0].resolve({ de: 'a vieja' }));
  await h.actuar(() => caso.lecturas.cola[1].resolve({ de: 'b' }));
  assert.equal(h.actual.jerarquia, null);
  assert.equal(h.actual.loadingJerarquia, true);
  await h.actuar(() => caso.lecturas.cola[2].resolve({ de: 'a' }));
  assert.equal(h.actual.jerarquia.de, 'a');
});

test('useTenantUsuarios: dos avisos en vivo fuera de orden dejan la lectura más reciente', async () => {
  const caso = usuariosTenant();
  const h = await caso.montar();
  await h.actuar(() => caso.lecturas.cola[0].resolve({ n: 0 }));
  await h.actuar(() => { void caso.emitir(); });
  await h.actuar(() => { void caso.emitir(); });
  await h.actuar(() => caso.lecturas.cola[2].resolve({ n: 2 }));
  await h.actuar(() => caso.lecturas.cola[1].resolve({ n: 1 }));
  assert.equal(h.actual.jerarquia.n, 2);
});

// ── useContextoComisiones ────────────────────────────────────────────────────
test('useContextoComisiones: un callback de una apertura anterior no vuelve a ser vigente ni al repetir la clave', async () => {
  let sesion = { token: 'jwt', user: { _id: 'a', rol: 'ADMIN' } };
  const { useContextoComisiones } = cargar('src/app/hooks/comisiones/useContextoComisiones.ts', {
    '@/app/providers/AuthProvider': { useAuth: () => sesion },
  });
  const h = await montar(({ apertura }) => useContextoComisiones(apertura), { apertura: 'x' });
  const primera = h.actual;
  assert.equal(primera.vigente(), true);
  await h.actualizar({ apertura: 'x', repintado: 1 });
  assert.equal(h.actual.scope, primera.scope, 'un repintado conserva el ámbito');
  await h.actualizar({ apertura: 'y' });
  assert.equal(primera.vigente(), false);
  await h.actualizar({ apertura: 'x' });
  assert.equal(primera.vigente(), false);
  assert.equal(h.actual.vigente(), true);
  const antesDeCambiarRol = h.actual;
  sesion = { token: 'jwt', user: { _id: 'a', rol: 'CLIENTE' } };
  await h.actualizar({ repintado: 2 });
  assert.equal(antesDeCambiarRol.vigente(), false, 'cambiar de rol también invalida');
  const ultima = h.actual;
  await h.desmontar();
  assert.equal(ultima.vigente(), false);
  assert.equal(ultima.estaMontado(), false);
});

// ── useTerminosRegistro ──────────────────────────────────────────────────────
function terminos() {
  const lecturas = peticiones();
  const { useTerminosRegistro } = cargar('src/app/hooks/acceso/useTerminosRegistro.ts', {
    '@/app/services/terminosRegistroService': { obtenerTerminosRegistro: lecturas.fn },
    '@/app/realtime/contenidoPublicoRealtime': { useContenidoPublicoEnVivo: nada },
  });
  return { lecturas, montar: () => montar(() => useTerminosRegistro(), {}) };
}

test('useTerminosRegistro: reintentar descarta aceptación y documento, y el intento viejo no pisa al nuevo', async () => {
  const caso = terminos();
  const h = await caso.montar();
  await h.actuar(() => h.actual.reintentar());
  assert.equal(caso.lecturas.fn.llamadas.length, 2);
  await h.actuar(() => caso.lecturas.cola[1].resolve({ documento: { id: 'v2' } }));
  await h.actuar(() => caso.lecturas.cola[0].reject(new Error('tarde')));
  assert.equal(h.actual.documento.id, 'v2');
  assert.equal(h.actual.error, '');

  await h.actuar(() => h.actual.setAceptado(true));
  const antes = h.commits.length;
  await h.actuar(() => h.actual.reintentar());
  const reiniciado = h.commits.slice(antes).find((c) => c.cargando);
  assert.equal(reiniciado.aceptado, false);
  assert.equal(reiniciado.documento, null);
  assert.equal(h.actual.cargando, true);
  await h.actuar(() => caso.lecturas.cola[2].reject(new Error('caído')));
  assert.equal(h.actual.cargando, false);
  assert.match(h.actual.error, /No pudimos cargar/);
});
