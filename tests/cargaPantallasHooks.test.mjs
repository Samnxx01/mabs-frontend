// Indicadores de carga de cuatro pantallas tras quitar los setState en efectos: panel de membresía, ficha de
// producto, enlace de recuperación y login. React real; servicios, router y formularios simulados. Sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisosSimulados, cargar, diferida, espia, montar } from './helpers/montarConReact.mjs';

const nada = () => {};
/** Cola de peticiones: cada llamada queda pendiente hasta resolverla desde la prueba. */
function peticiones() {
  const cola = [];
  const fn = espia(() => { const d = diferida(); cola.push(d); return d.promise; });
  return { fn, cola };
}

// ── useMembershipDashboard ───────────────────────────────────────────────────
function panelMembresia() {
  const avisos = avisosSimulados();
  const listar = peticiones();
  let avisoRealtime;
  const { useMembershipDashboard } = cargar('src/app/presentation/pages/membresia/hooks/useMembershipDashboard.ts', {
    ...avisos.modulos,
    '@/app/realtime/useComisionesRealtime': { useComisionesRealtime: (fn) => { avisoRealtime = fn; } },
    '@/app/services/membresia/membershipDashboardService': {
      getReferidoListarMiMembresia: listar.fn,
      postReferidoMembresiasEnviarRenovacion: async () => ({ msg: 'enviado' }),
    },
  }, { console: { error: nada } });
  const hook = () => useMembershipDashboard({ auth: { tenantScope: { tenantSuperAdminId: 'sa' } } }, true);
  return { avisos, listar, montar: () => montar(hook, {}), emitir: (scopes) => avisoRealtime({ scopes }) };
}
const respuestaReferidos = (n) => ({ usuarios: [{ referidos: Array.from({ length: n }, (_, i) => ({ relacionId: `r${i}`, usuario: { _id: `u${i}` } })), vouchers: [] }] });

test('useMembershipDashboard: nace cargando, pide una sola vez y termina en false', async () => {
  const caso = panelMembresia();
  const h = await caso.montar();
  assert.equal(h.commits[0].loadingReferidos, true);
  assert.equal(caso.listar.fn.llamadas.length, 1);
  await h.actuar(() => caso.listar.cola[0].resolve(respuestaReferidos(0)));
  assert.equal(h.actual.loadingReferidos, false);
  assert.equal(h.actual.tieneTenant, true);
  assert.equal(caso.listar.fn.llamadas.length, 1);
});

test('useMembershipDashboard: un aviso de «referidos» vuelve a marcar carga; otro alcance no pide nada', async () => {
  const caso = panelMembresia();
  const h = await caso.montar();
  await h.actuar(() => caso.listar.cola[0].resolve(respuestaReferidos(0)));
  await h.actuar(() => { void caso.emitir(['catalogo']); });
  assert.equal(caso.listar.fn.llamadas.length, 1);
  await h.actuar(() => { void caso.emitir(['referidos']); });
  assert.equal(h.actual.loadingReferidos, true);
  assert.equal(caso.listar.fn.llamadas.length, 2);
  await h.actuar(() => caso.listar.cola[1].resolve(respuestaReferidos(2)));
  assert.equal(h.actual.loadingReferidos, false);
  assert.equal(h.actual.totalReferrals, 2);
});

test('useMembershipDashboard: un fallo avisa y no deja la carga colgada', async () => {
  const caso = panelMembresia();
  const h = await caso.montar();
  await h.actuar(() => caso.listar.cola[0].reject(new Error('caído')));
  assert.equal(h.actual.loadingReferidos, false);
  assert.deepEqual(caso.avisos.lista, [['error', 'Error al cargar datos de referidos']]);
});

// ── useDetalleProducto ───────────────────────────────────────────────────────
function fichaProducto(idInicial = 'a') {
  const avisos = avisosSimulados();
  const obtener = peticiones();
  const navigate = espia();
  let id = idInicial;
  const { useDetalleProducto } = cargar('src/app/presentation/pages/producto/hooks/useDetalleProducto.ts', {
    ...avisos.modulos,
    'react-router-dom': { useParams: () => ({ id }), useNavigate: () => navigate },
    '@/app/services/productosService': {
      default: { obtenerProductoPublico: obtener.fn },
      getProductoDescripcionCompleta: () => '', mapProducto: (p) => ({ name: p.nombre }),
    },
    '@/app/realtime/contenidoPublicoRealtime': { useContenidoPublicoEnVivo: nada },
    '@/app/providers/CartProvider': { useCart: () => ({ addToCart: async () => {} }) },
    '@/app/services/productoDetalleVista': {
      IMAGEN_PRODUCTO_PLACEHOLDER: 'sin-imagen', coloresProducto: () => [], imagenesProducto: (p) => p.imagenes ?? [], productoParaCarrito: (p) => p,
    },
  });
  return {
    avisos, obtener, navigate,
    montar: () => montar(() => useDetalleProducto(), {}),
    /** Simula la navegación a otra ficha: cambia el parámetro de la URL y repinta. */
    async irA(h, nuevo) { id = nuevo; await h.actualizar({ ruta: nuevo }); },
  };
}

test('useDetalleProducto: nace cargando, pide una vez y termina en false', async () => {
  const caso = fichaProducto();
  const h = await caso.montar();
  assert.equal(h.commits[0].loading, true);
  assert.deepEqual(caso.obtener.fn.llamadas, [['a']]);
  await h.actuar(() => caso.obtener.cola[0].resolve({ nombre: 'A', imagenes: ['a.png'] }));
  assert.equal(h.actual.loading, false);
  assert.equal(h.actual.producto.nombre, 'A');
  assert.equal(h.actual.selectedImage, 'a.png');
});

test('useDetalleProducto: cambiar de id marca la carga en el primer cuadro del producto nuevo', async () => {
  const caso = fichaProducto();
  const h = await caso.montar();
  await h.actuar(() => caso.obtener.cola[0].resolve({ nombre: 'A' }));
  const antes = h.commits.length;
  await caso.irA(h, 'b');
  assert.equal(h.commits[antes].loading, true, 'no se pinta la ficha anterior como ya cargada');
  assert.deepEqual(caso.obtener.fn.llamadas, [['a'], ['b']]);
  await h.actuar(() => caso.obtener.cola[1].resolve({ nombre: 'B' }));
  assert.equal(h.actual.loading, false);
  assert.equal(h.actual.producto.nombre, 'B');
});

test('useDetalleProducto: la respuesta tardía del id anterior no pisa el producto nuevo', async () => {
    const caso = fichaProducto();
    const h = await caso.montar();
    await caso.irA(h, 'b');
    await h.actuar(() => caso.obtener.cola[1].resolve({ nombre: 'B' }));
    await h.actuar(() => caso.obtener.cola[0].resolve({ nombre: 'A' }));
    assert.equal(h.actual.producto.nombre, 'B');
  });

test('useDetalleProducto: el fallo tardío del id anterior no saca de la ficha nueva', async () => {
    const caso = fichaProducto();
    const h = await caso.montar();
    await caso.irA(h, 'b');
    await h.actuar(() => caso.obtener.cola[0].reject(new Error('404')));
    assert.equal(caso.navigate.llamadas.length, 0);
    assert.equal(h.actual.loading, true, 'el producto nuevo sigue cargando');
  });

// ── useRecuperarContrasenaToken ──────────────────────────────────────────────
function enlaceRecuperacion(tokenInicial) {
  const validar = peticiones();
  const setValue = espia();
  const formulario = { setValue };
  let token = tokenInicial;
  const { useRecuperarContrasenaToken } = cargar('src/app/presentation/pages/recuperar-contrasena/hooks/useRecuperarContrasenaToken.ts', {
    'react-router-dom': {
      useNavigate: () => nada, useParams: () => ({}), useSearchParams: () => [new URLSearchParams(token ? { token } : {})],
    },
    'react-hook-form': { useForm: () => formulario },
    '@hookform/resolvers/zod': { zodResolver: () => nada },
    '@/app/services/splashLogoService': { fetchSplashLogo: async () => null, resolveSplashLogoUrl: () => null },
    '@/app/services/acceso/recuperarContrasenaTokenService': {
      getRecuperacionSeguridadPasswordValidar: validar.fn, postRecuperacionSeguridadCambioPasswordTodos: async () => {},
    },
    '@/app/presentation/pages/recuperar-contrasena/hooks/recuperarContrasenaTokenTipos': { schema: {} },
    '@/app/hooks/branding/useVersionContenidoPublico': { useVersionContenidoPublico: () => 0 },
  });
  return {
    validar, setValue,
    montar: () => montar(() => useRecuperarContrasenaToken(), {}),
    async cambiarToken(h, nuevo) { token = nuevo; await h.actualizar({ ruta: nuevo }); },
  };
}

test('useRecuperarContrasenaToken: sin token no valida y deja de «validando» desde el primer cuadro', async () => {
  const caso = enlaceRecuperacion('');
  const h = await caso.montar();
  assert.equal(h.commits[0].validandoToken, false);
  assert.equal(h.actual.tokenValido, false);
  assert.equal(caso.validar.fn.llamadas.length, 0);
});

test('useRecuperarContrasenaToken: con token valida una sola vez aunque se repinte', async () => {
  const caso = enlaceRecuperacion('abc');
  const h = await caso.montar();
  assert.equal(h.commits[0].validandoToken, true);
  await h.actuar(() => h.actual.setVerPass(true));
  await h.actualizar({ otra: 1 });
  assert.deepEqual(caso.validar.fn.llamadas, [['abc']]);
  await h.actuar(() => caso.validar.cola[0].resolve({ data: { correo: ' Ana@X.co ' } }));
  assert.equal(h.actual.validandoToken, false);
  assert.equal(h.actual.tokenValido, true);
  assert.equal(h.actual.correoRegistrado, 'ana@x.co');
  assert.deepEqual(caso.setValue.llamadas[0].slice(0, 2), ['correo', 'ana@x.co']);
  assert.equal(caso.validar.fn.llamadas.length, 1);
});

test('useRecuperarContrasenaToken: un token nuevo vuelve a validar y la respuesta del anterior se ignora', async () => {
  const caso = enlaceRecuperacion('viejo');
  const h = await caso.montar();
  await caso.cambiarToken(h, 'nuevo');
  assert.equal(h.actual.validandoToken, true);
  await h.actuar(() => caso.validar.cola[0].resolve({ correo: 'viejo@x.co' }));
  assert.equal(h.actual.correoRegistrado, '');
  assert.equal(h.actual.validandoToken, true);
  await h.actuar(() => caso.validar.cola[1].reject(new Error('Enlace expirado.')));
  assert.equal(h.actual.validandoToken, false);
  assert.equal(h.actual.tokenValido, false);
  assert.equal(h.actual.errorApi, 'Enlace expirado.');
});

// ── useLogin ─────────────────────────────────────────────────────────────────
function pantallaLogin(guardadas) {
  const formulario = { reset: espia() };
  const recordar = espia();
  const olvidar = espia();
  const login = espia(async () => ({ usuario: { _id: 'u' }, requiereActualizacion: true }));
  const { useLogin } = cargar('src/app/presentation/pages/login/hooks/useLogin.ts', {
    ...avisosSimulados().modulos,
    '@/app/hooks/useImagenPrecargada': { useImagenPrecargada: () => false },
    '@/app/hooks/branding/useVersionContenidoPublico': { useVersionContenidoPublico: () => 0 },
    '@/app/hooks/useTurnstile': { useTurnstile: () => ({ ready: true, token: 't', reset: nada }) },
    '@/app/services/authService': {},
    'react-router-dom': { useNavigate: () => nada },
    'react-hook-form': { useForm: () => formulario },
    '@hookform/resolvers/zod': { zodResolver: () => nada },
    '@/app/providers/AuthProvider': { useAuth: () => ({ login }) },
    '@/app/services/splashLogoService': { fetchSplashLogo: async () => null, resolveSplashLogoUrl: () => null },
    '@/app/services/brandingWidget': { obtenerBrandingPublico: async () => null },
    '@/app/utils/normalizeImageRenderUrl': { normalizeImageRenderUrl: (x) => x },
    '@/app/services/routeService': { getAdminHomeRoute: async () => null },
    '@/app/services/governedNavigation': { getGovernedPostLoginPath: () => '/', isGovernedPathConfigured: () => true },
    '@/app/services/savedLoginCredentialsService': {
      readSavedLoginCredentials: () => guardadas, persistSavedLoginCredentials: recordar, clearSavedLoginCredentials: olvidar,
    },
    '@/app/services/checkoutLoginFlowService': { consumeCheckoutLoginFlow: () => null },
    '@/app/presentation/pages/login/hooks/loginTipos': { loginSchema: {}, EMPTY_FIELDS_MESSAGE: '', CREDENTIAL_ERROR_MESSAGE: '' },
  }, { setTimeout: () => 0 });
  return { formulario, recordar, olvidar, montar: () => montar(() => useLogin(), {}) };
}

test('useLogin: con credenciales guardadas nace marcado y rellena el correo sin contraseña', async () => {
  const caso = pantallaLogin({ correo: 'ana@x.co' });
  const h = await caso.montar();
  assert.equal(h.commits[0].rememberCredentials, true);
  assert.deepEqual(caso.formulario.reset.llamadas, [[{ correo: 'ana@x.co', password: '' }]]);
  await h.actuar(() => h.actual.setRememberCredentials(false));
  await h.actualizar({ otra: 1 });
  assert.equal(h.actual.rememberCredentials, false, 'desmarcar no se revierte al repintar');
  await h.actuar(() => h.actual.onValidSubmit({ correo: 'ana@x.co', password: 'p' }));
  assert.equal(caso.olvidar.llamadas.length, 1);
  assert.equal(caso.recordar.llamadas.length, 0);
});

test('useLogin: sin credenciales guardadas nace desmarcado; marcarlo las guarda al entrar', async () => {
  const caso = pantallaLogin(null);
  const h = await caso.montar();
  assert.equal(h.actual.rememberCredentials, false);
  assert.equal(caso.formulario.reset.llamadas.length, 0);
  await h.actuar(() => h.actual.setRememberCredentials(true));
  await h.actuar(() => h.actual.onValidSubmit({ correo: 'luis@x.co', password: 'p' }));
  assert.deepEqual(caso.recordar.llamadas, [['luis@x.co']]);
});
