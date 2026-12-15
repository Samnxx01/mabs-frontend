// Escenarios de los tres proveedores con sesión, marca y carrito: cada uno devuelve la traza completa de efectos.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cargarProveedor, montarProveedor } from './trazaProveedor.mjs';

const carpeta = path.join(process.cwd(), 'src', 'app', 'providers');
const paginaCarrito = path.join(process.cwd(), 'src', 'app', 'presentation', 'pages', 'carrito');
const carpetaDe = (nombre) => (nombre === 'Carrito' ? paginaCarrito : carpeta);
const leer = (nombre, dirFuentes) => readFileSync(path.join(dirFuentes || carpetaDe(nombre), `${nombre}.tsx`), 'utf8');

const REALES = {
  AuthProvider: /services\/sesion\/(usuarioSesionStorage|eventosSesion|perfilClienteSesion)|hooks\/sesion\//,
  BrandingProvider: /services\/branding\/|hooks\/branding\/|services\/sesion\/eventosSesion/,
  Carrito: /services\/carrito\/|hooks\/carrito\/(useCarritoPantalla|useCheckoutCarrito|useManejadoresCarrito)/,
  CartProvider: /services\/carrito\/|hooks\/carrito\/|components\/carrito\/(cartColorQtyCache|CartItemColores)/,
};

/** Carga un proveedor actual, o una copia suya guardada en `dirFuentes` (para comparar antes y después). */
export const cargar = (nombre, dirFuentes) => cargarProveedor(leer(nombre, dirFuentes), carpetaDe(nombre), {
  reales: REALES[nombre],
  miembros: { authService: ['getCurrentSession', 'login', 'logout'] },
});

const USUARIO = { _id: 'u1', correo: 'a@b.co', rol: 'ADMIN', nombre: 'Ana', herenciaTenantCancelada: true };
const respuestaSesion = (cancelada) => ({
  ok: true,
  usuario: { _id: 'u1', correo: 'a@b.co', rol: 'ADMIN', nombre: 'Ana', herenciaTenantCancelada: true },
  perfil: { _id: 'p1', nombre_cliente: ' Ana María ', apellido: 'Paz', cc: 123, telefono: '' },
  sesion: { usuarioPrincipalRol: true, hayPrincipalEnMiRol: 'si', herenciaTenantCancelada: cancelada },
});

/** Escenarios de AuthProvider. */
export async function escenariosAuth(Proveedor) {
  const salida = {};
  const correr = async (nombre, opciones, pasos = async () => {}, alMontar = () => {}) => {
    const token = { valor: opciones.token === undefined ? 'tk' : opciones.token };
    const m = montarProveedor(Proveedor, {
      ...opciones,
      externos: {
        'sesionService.getAuthToken': () => token.valor,
        'sesionService.limpiarSesion': () => { token.valor = null; },
        'socket.getSocket': () => null,
        'authService.getCurrentSession': () => Promise.resolve(respuestaSesion(true)),
        'authService.logout': () => Promise.resolve(),
        ...opciones.externos,
      },
    });
    alMontar(m);
    await m.asentar();
    await pasos(m, token);
    await m.asentar();
    const valor = m.valor();
    m.desmontar();
    salida[nombre] = { traza: m.traza, local: m.local(), usuario: valor.user, token: valor.token, autenticado: valor.isAuthenticated, cargando: valor.loading };
  };

  await correr('sin token', { token: null, local: { user: '{"_id":"viejo"}' } });
  await correr('sesion sin cambio de herencia', { local: { user: JSON.stringify(USUARIO) } });
  const conHerencia = { 'authService.getCurrentSession': () => Promise.resolve(respuestaSesion(false)) };
  await correr('cambia la herencia y recarga', { local: { user: JSON.stringify(USUARIO) }, externos: conHerencia });
  await correr('cambia la herencia ya recargada', { local: { user: JSON.stringify(USUARIO) }, sesion: { mabs_recarga_herencia: 'false' }, externos: conHerencia });
  await correr('herencia con sessionStorage roto', { local: { user: JSON.stringify(USUARIO) }, externos: conHerencia }, undefined,
    () => { globalThis.sessionStorage = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => {} }; });
  await correr('herencia con usuario guardado corrupto', {
    local: { user: '{roto' },
    externos: { 'authService.getCurrentSession': () => Promise.resolve({ sesion: { herenciaTenantCancelada: true } }) },
  });
  await correr('401 cierra la sesion', {
    local: { user: JSON.stringify(USUARIO) },
    externos: { 'authService.getCurrentSession': () => Promise.reject(Object.assign(new Error('x'), { status: 401 })) },
  });
  await correr('401 en el mensaje', { externos: { 'authService.getCurrentSession': () => Promise.reject(new Error('[401] fuera')) } });
  await correr('otro error no cierra', { externos: { 'authService.getCurrentSession': () => Promise.reject(Object.assign(new Error('x'), { status: 500 })) } });
  await correr('sin BroadcastChannel', { conBroadcast: false, local: { user: JSON.stringify(USUARIO) } });
  await correr('eventos de foco y almacenamiento', { local: { user: JSON.stringify(USUARIO) }, visible: 'visible' }, async (m, token) => {
    const marca = (t) => m.traza.push(['--', t]);
    marca('focus'); m.emitir('window:focus'); await m.asentar();
    marca('visibilidad'); m.emitir('document:visibilitychange'); await m.asentar();
    globalThis.document.visibilityState = 'hidden';
    marca('oculta'); m.emitir('document:visibilitychange'); await m.asentar();
    for (const key of ['otra', 'token', 'mabs_sesion', 'user', null]) { marca(`storage ${key}`); m.emitir('window:storage', { key }); await m.asentar(); }
    marca('evento local'); m.emitir('window:mabs-auth-changed'); await m.asentar();
    marca('canal'); m.emitirCanal(); await m.asentar();
    marca('usuario corrupto'); m.ponerLocal('user', '{roto'); m.emitir('window:storage', { key: 'user' }); await m.asentar();
    marca('sin token'); token.valor = null; m.ponerLocal('user', JSON.stringify(USUARIO)); m.emitir('window:mabs-auth-changed'); await m.asentar();
    marca('desmontar'); m.desmontar();
  });
  for (const [nombre, respuesta] of [['login con token', { token: 'nuevo', usuario: USUARIO }], ['login sin usuario', { msg: 'no' }], ['login cookie', { usuario: USUARIO }]]) {
    await correr(nombre, { token: null, externos: { 'authService.login': () => Promise.resolve(respuesta) } }, async (m) => {
      await m.valor().login({ correo: 'a', contrasena: 'b' });
    });
  }
  await correr('login falla', { token: null, externos: { 'authService.login': () => Promise.reject(new Error('mal')) } }, async (m) => {
    await m.valor().login({}).catch((e) => m.traza.push(['--', e.message]));
  });
  for (const [nombre, logout] of [['logout', () => Promise.resolve()], ['logout con fallo', () => Promise.reject(new Error('caido'))]]) {
    await correr(nombre, { local: { user: JSON.stringify(USUARIO) }, externos: { 'authService.logout': logout } }, async (m) => { await m.valor().logout(); });
  }
  await correr('sincroniza perfil', { local: { user: JSON.stringify(USUARIO) } }, async (m) => {
    m.valor().syncClientProfile(null); await m.asentar();
    m.valor().syncClientProfile({ iud: 'p2', nombre: 'Beto', documentoIntentidad: '99', telefono: 300 }); await m.asentar();
    await m.valor().refreshUserProfile();
  });
  const diferida = () => { let resolver; let rechazar; const promesa = new Promise((s, f) => { resolver = s; rechazar = f; }); return { promesa, resolver, rechazar }; };
  for (const [nombre, fin] of [['respuesta tardia tras logout', (d) => d.resolver(respuestaSesion(false))], ['401 tardio tras logout', (d) => d.rechazar(Object.assign(new Error('x'), { status: 401 }))]]) {
    const d = diferida();
    await correr(nombre, { local: { user: JSON.stringify(USUARIO) }, externos: { 'authService.getCurrentSession': () => d.promesa } }, async (m) => {
      await m.valor().logout(); await m.asentar(); fin(d);
    });
  }
  const lenta = diferida();
  await correr('consulta en curso se comparte', { local: { user: JSON.stringify(USUARIO) }, externos: { 'authService.getCurrentSession': () => lenta.promesa } }, async (m) => {
    const a = m.valor().refreshUserProfile(); const b = m.valor().refreshUserProfile();
    m.emitir('window:focus'); lenta.resolver(respuestaSesion(true)); await a; await b;
  });
  await correr('login durante la validacion inicial', { local: { user: JSON.stringify(USUARIO) }, externos: { 'authService.login': () => Promise.resolve({ token: 'n2', usuario: USUARIO }) } }, async (m) => {
    await m.valor().login({});
  });
  await correr('login rechazado con 401', { token: null, externos: { 'authService.login': () => Promise.reject(Object.assign(new Error('[401] mal'), { status: 401 })) } }, async (m) => {
    await m.valor().login({}).catch((e) => m.traza.push(['--', e.message, e.status]));
  });
  await correr('logout sin token', { token: null }, async (m) => { await m.valor().logout(); });
  await correr('logout con 401', { local: { user: JSON.stringify(USUARIO) }, externos: { 'authService.logout': () => Promise.reject(Object.assign(new Error('[401]'), { status: 401 })) } }, async (m) => { await m.valor().logout(); });
  await correr('socket ya conectado', { local: { user: JSON.stringify(USUARIO) }, externos: { 'socket.getSocket': () => ({}) } });
  await correr('respuesta vacia', { local: { user: JSON.stringify(USUARIO) }, externos: { 'authService.getCurrentSession': () => Promise.resolve({}) } });
  return salida;
}

/** Escenarios de BrandingProvider. */
export async function escenariosBranding(Proveedor) {
  const salida = {};
  const BRANDING = {
    tipografia: { fontFamilyBase: 'Inter', fontFamilyHeading: '', extras: { a: '1', vacio: '' } },
    botones: { radius: '4px', fontWeight: '600', extras: { b: '2' } },
    paleta: { extras: { c: '3' } },
    tokens: { d: '4' },
    widgets: { routes: [
      { route: '/tienda/*', overrides: { botones: { radius: '9px' }, tokens: { e: '5' } } },
      { route: '/exacta', overrides: { tipografia: { fontFamilyBase: 'Mono' } } },
      { route: '', overrides: { tokens: { nunca: '1' } } },
    ] },
  };
  const correr = async (nombre, { branding = () => Promise.resolve(BRANDING), colores = () => Promise.resolve({ colores: { x: 1 } }), restaurar = true, ruta = '/tienda/a', pasos } = {}) => {
    const estado = { token: ' tk ', ruta, socket: null };
    const manejadores = {};
    const m = montarProveedor(Proveedor, {
      externos: {
        'react-router-dom.useLocation': () => ({ pathname: estado.ruta }),
        'sesionService.getAuthToken': () => estado.token,
        'socketService.getSocket': () => estado.socket,
        'brandingWidget.obtenerBrandingPublico': () => branding(),
        'coloresAppService.obtenerColoresPublico': () => colores(),
        'coloresAppService.fusionarColoresApp': (c) => ({ fusion: c ?? null }),
        'ColorUtils.restaurarPaletaLocal': () => restaurar,
        'contenidoPublicoRealtime.useContenidoPublicoEnVivo': (_, fn) => { manejadores.vivo = fn; },
      },
    });
    const socket = {
      on: (e, fn) => { m.traza.push(['socket.on', e]); manejadores.paleta = fn; },
      off: (e, fn) => { m.traza.push(['socket.off', e, fn === manejadores.paleta]); },
    };
    await m.asentar();
    await pasos?.(m, estado, socket, manejadores);
    await m.asentar();
    m.desmontar();
    salida[nombre] = { traza: m.traza, estilos: [...m.estilos] };
  };
  await correr('branding con rutas', {
    pasos: async (m, estado, socket, manejadores) => {
      const marca = (t) => m.traza.push(['--', t]);
      marca('tic sin socket'); m.tic();
      estado.socket = socket; marca('tic con socket'); m.tic(); m.tic();
      marca('paleta vacia'); manejadores.paleta({}); manejadores.paleta(undefined);
      marca('paleta'); manejadores.paleta({ colores: { y: 2 } });
      marca('mutacion'); m.mutar(); await m.asentar();
      marca('canal publico'); manejadores.vivo(); await m.asentar();
      marca('cambia ruta'); estado.ruta = '/exacta'; m.renderizar(); await m.asentar();
      marca('mismo token'); m.emitir('window:storage'); await m.asentar();
      marca('sin token'); estado.token = '  '; m.emitir('window:mabs-auth-changed'); await m.asentar();
    },
  });
  await correr('sin branding', { branding: () => Promise.resolve(null), pasos: async (m) => { m.mutar(); } });
  await correr('branding falla y paleta falla sin cache', {
    branding: () => Promise.reject(new Error('x')), colores: () => Promise.reject(new Error('y')), restaurar: false,
  });
  await correr('paleta falla con cache', { colores: () => Promise.reject(new Error('y')), ruta: '/otra' });
  return salida;
}

/** Escenarios de CartProvider. */
export async function escenariosCarrito(Proveedor) {
  const salida = {};
  const item = (extra = {}) => ({
    productoId: 'p1', nombre: 'Camisa', cantidad: 2, precioUnitario: 100, subtotalNeto: 180, subtotalBruto: 200,
    stockDisponible: 5, stockSuficiente: true, _id: 'i1', ...extra,
  });
  const carrito = (extra = {}) => ({
    _id: 'c1', estado: 'ACTIVO', total: 500, totalImpuestos: 19, totalDescuentoCodigo: 10,
    items: [item({ colorPantone: ' 186C ', colorNombre: '', colorHex: '' }), item({ productoId: 'p2', _id: undefined, iud: 'i2', cantidadMaxima: 3, totalConImpuestos: 238 }), item({ productoId: 'p3', _id: 'i3' })],
    ...extra,
  });
  const local = () => ({
    cart_images: JSON.stringify({ p1: 'a.png' }),
    cart_colors: JSON.stringify({ p2: { pantone: 'X', name: 'x' }, p3: [{ pantone: 'A' }, null, { pantone: 'B' }], p9: [{ pantone: 'Z' }], p4: 'mal' }),
  });
  const correr = async (nombre, { inicial = carrito(), almacen = local(), externos = {}, pasos } = {}) => {
    const responder = () => Promise.resolve(carrito());
    const m = montarProveedor(Proveedor, {
      local: almacen,
      externos: {
        'carritoService.default.obtenerOCrear': () => Promise.resolve(inicial),
        'carritoService.default.agregarItem': responder,
        'carritoService.default.eliminarItem': responder,
        'carritoService.default.actualizarCantidad': responder,
        'carritoService.default.vaciar': () => Promise.resolve(carrito({ items: [] })),
        'carritoService.default.aplicarDescuento': responder,
        'carritoService.default.removerDescuento': responder,
        'carritoService.default.obtenerPorIdSeguro': () => Promise.resolve(carrito()),
        'carritoService.default.sincronizar': () => Promise.resolve({ carrito: carrito(), alertas: [{ sku: 'a', mensaje: 'm' }] }),
        'carritoService.getCarritoPublicId': (c) => c?._id || '',
        'productosService.default.obtenerProductoPublico': () => Promise.resolve({ productoVentaRelacion: { coloresPermitidos: ['r'], cantidadColoresRender: 2 } }),
        'productColorUtils.mapColoresPermitidos': () => [{ pantone: 'N', name: 'n' }],
        'productColorUtils.resolverColorUnicoParaCarrito': (c) => c[0],
        ...externos,
      },
    });
    const errores = [];
    await m.asentar();
    const paso = async (t, fn) => {
      m.traza.push(['--', t]);
      try { const r = await fn(); if (r !== undefined) m.traza.push(['resultado', JSON.parse(JSON.stringify(r))]); } catch (e) { errores.push(`${t}: ${e.message}`); }
      await m.asentar();
    };
    await pasos?.(paso, m);
    const v = m.valor();
    m.desmontar();
    const sinFecha = (items) => items.map(({ addedAt, ...resto }) => resto);
    salida[nombre] = { traza: m.traza, errores, local: m.local(), items: JSON.parse(JSON.stringify(sinFecha(v.cartItems))), resumen: v.cartSummary, id: v.backendCartId };
  };
  await correr('operaciones', {
    pasos: async (paso, m) => {
      const v = () => m.valor();
      await paso('agregar con color e imagen', () => v().addToCart({ id: 'p5', image: 'b.png', color: { pantone: 'K' } }, 2));
      await paso('agregar sin color', () => v().addToCart({ id: 'p6' }, 1));
      await paso('colores disponibles', () => v().getAvailableColors('p3'));
      await paso('cuenta', () => [v().getItemCount('p1', '186C'), v().getItemCount('p1'), v().isInCart('p3', undefined), v().isInCart('zz')]);
      await paso('eliminar por id de linea', () => v().removeFromCart('p1', undefined, 'i1'));
      await paso('eliminar por producto y color', () => v().removeFromCart('p2', 'X'));
      await paso('eliminar inexistente', () => v().removeFromCart('p1', 'nada'));
      await paso('cantidad', () => v().updateQuantity('p1', '186C', 4));
      await paso('cantidad cero', () => v().updateQuantity('p1', '186C', 0));
      await paso('cantidad sin linea', () => v().updateQuantity('zz', undefined, 3));
      await paso('variante', () => v().updateVariantQuantity(v().cartItems[0], { pantone: '186C' }, 3));
      await paso('variante nueva', () => v().updateVariantQuantity(v().cartItems[0], { pantone: 'OTRO' }, 3));
      await paso('variante cero', () => v().updateVariantQuantity(v().cartItems[0], { pantone: '186C' }, 0));
      await paso('variante inexistente cero', () => v().updateVariantQuantity(v().cartItems[0], { pantone: 'NO' }, -1));
      await paso('otro color', () => v().addColorVariant(v().cartItems[0], { pantone: 'Q' }));
      await paso('descuento', () => v().aplicarDescuento('ABC'));
      await paso('quitar descuento', () => v().removerDescuento());
      await paso('sincronizar', () => v().sincronizar());
      await paso('evento ajustado', () => m.emitir('window:const:CARRITO_AJUSTADO_EVENT'));
      await paso('asegurar', () => v().ensureBackendCart());
      await paso('vaciar', () => v().clearCart());
    },
  });
  // La tercera línea no trae color del backend y tiene dos cacheados: es una línea heredada multicolor.
  await correr('linea heredada', {
    almacen: { ...local(), cart_color_qty: JSON.stringify({ p3: { A: 1, B: 1 }, p9: { Z: 1 } }) },
    pasos: async (paso, m) => {
      await paso('reparte', () => m.valor().updateVariantQuantity(m.valor().cartItems[2], { pantone: 'B' }, 4));
      await paso('baja un tono', () => m.valor().updateVariantQuantity(m.valor().cartItems[2], { pantone: 'A' }, -2));
      await paso('queda en cero', () => m.valor().updateVariantQuantity({ ...m.valor().cartItems[2], quantity: 0 }, { pantone: 'A' }, 0));
    },
  });
  const falla = (mensaje) => () => Promise.reject(new Error(mensaje));
  await correr('sin conexion al montar', {
    externos: { 'carritoService.default.obtenerOCrear': falla('sin red') },
    pasos: async (paso, m) => {
      await paso('agregar', () => m.valor().addToCart({ id: 'p5', color: { pantone: 'K' } }, 1));
      await paso('asegurar', () => m.valor().ensureBackendCart());
      await paso('sincronizar', () => m.valor().sincronizar());
      await paso('variante', () => m.valor().updateVariantQuantity({ id: 'p1' }, { pantone: 'A' }, 1));
      await paso('quitar descuento', () => m.valor().removerDescuento());
    },
  });
  await correr('operaciones que fallan', {
    externos: {
      'carritoService.default.agregarItem': falla('[500] agregar'),
      'carritoService.default.eliminarItem': falla('[500] eliminar'),
      'carritoService.default.actualizarCantidad': falla('[409] cantidad'),
      'carritoService.default.sincronizar': falla('[500] sync'),
      'carritoService.default.vaciar': falla('[500] vaciar'),
      'carritoService.default.aplicarDescuento': falla('codigo'),
      'productosService.default.obtenerProductoPublico': falla('producto'),
    },
    pasos: async (paso, m) => {
      const v = () => m.valor();
      await paso('agregar', () => v().addToCart({ id: 'p6', image: 'c.png' }, 1));
      await paso('eliminar', () => v().removeFromCart('p1', undefined, 'i1'));
      await paso('cantidad', () => v().updateQuantity('p1', '186C', 4));
      await paso('variante nueva', () => v().updateVariantQuantity(v().cartItems[0], { pantone: 'OTRO' }, 3));
      await paso('descuento', () => v().aplicarDescuento('X'));
      await paso('sincronizar', () => v().sincronizar());
      await paso('evento ajustado', () => m.emitir('window:const:CARRITO_AJUSTADO_EVENT'));
      await paso('asegurar', () => v().ensureBackendCart());
      await paso('vaciar', () => v().clearCart());
    },
  });
  for (const [nombre, obtener] of [
    ['vaciar sin carrito remoto', () => Promise.resolve(null)],
    ['vaciar carrito cerrado', () => Promise.resolve(carrito({ estado: 'COMPLETADO' }))],
    ['vaciar con 404', () => Promise.reject(new Error('[404] Carrito no encontrado'))],
  ]) {
    await correr(nombre, { externos: { 'carritoService.default.obtenerPorIdSeguro': obtener }, pasos: async (paso, m) => paso('vaciar', () => m.valor().clearCart()) });
  }
  await correr('sin carrito', {
    inicial: carrito({ estado: 'CANCELADO', items: [], _id: '' }),
    externos: { 'productColorUtils.resolverColorUnicoParaCarrito': () => null, 'productColorUtils.mapColoresPermitidos': () => [{ pantone: '1' }, { pantone: '2' }] },
    pasos: async (paso, m) => {
      await paso('vaciar local', () => m.valor().clearCart());
      await paso('eliminar', () => m.valor().removeFromCart('p1'));
      await paso('descuento', () => m.valor().aplicarDescuento('A'));
      await paso('requiere color', () => m.valor().addToCart({ id: 'p7' }, 1));
      await paso('asegurar', () => m.valor().ensureBackendCart());
    },
  });
  await correr('almacenamiento corrupto', { almacen: { cart_images: '{roto', cart_colors: '{roto' }, pasos: async (paso, m) => paso('agregar', () => m.valor().addToCart({ id: 'p5', image: 'b.png', color: { pantone: 'K' } }, 1)) });
  return salida;
}

/** Escenarios de la página del carrito: flujo hacia checkout y datos de facturación. */
export async function escenariosCheckoutCarrito(Pagina) {
  const salida = {};
  const hijos = (nodo, predicado, hallados = []) => {
    if (Array.isArray(nodo)) nodo.forEach((n) => hijos(n, predicado, hallados));
    else if (nodo && typeof nodo === 'object' && nodo.props) {
      if (predicado(nodo.props)) hallados.push(nodo.props);
      Object.values(nodo.props).forEach((v) => hijos(v, predicado, hallados));
    }
    return hallados;
  };
  const correr = async (nombre, { user = null, backendCartId = 'c1', externos = {}, pasos }) => {
    let m;
    const registrar = (...d) => globalThis.__prov.anotar(...d);
    m = montarProveedor(Pagina, {
      externos: {
        'AuthProvider.useAuth': () => ({ user }),
        'CartProvider.useCart': () => ({
          cartItems: [{ id: 'p1', available: true, price: 10, quantity: 1 }], cartSummary: { subtotal: 10, total: 15010, tax: 0 },
          totalBackend: 0, totalImpuestos: 0, detalleImpuestos: [], alertas: [], backendCartId,
          ensureBackendCart: () => { registrar('ensureBackendCart'); return (externos.ensure || (() => Promise.resolve('c9')))(); },
        }),
        'react-router-dom.useNavigate': () => (...a) => registrar('navigate', ...a),
        'cartColorQtyCache.groupCartItemsByProduct': () => [],
        'themeColors.themeColor': (c) => `color:${c}`,
        'navegacionPrivada.getNavigationSearch': () => '?x=1',
        'generadorEnlaceVentasFlow.hydrateGeneradorEnlaceVentasAttribution': () => Promise.resolve(false),
        'sweetalert.swalFire': () => Promise.resolve({ isConfirmed: true }),
        'checkoutLoginFlowService.beginCheckoutLoginFlow': () => ({ flowId: 'f1' }),
        'governedNavigation.getGovernedLoginPath': () => '/login',
        'checkoutNavigation.getCheckoutPaymentPath': () => '/pago',
        'checkoutNavigation.buildCheckoutNavigationState': (x) => ({ estado: x }),
        'terceroService.default.obtenerMiContextoFacturacion': () => Promise.resolve({ existeTercero: true, datosFacturacion: { email: 'a', esTerceroAlterno: true } }),
        'carritoService.default.guardarDatosFacturacion': () => Promise.resolve({ _id: 'c2', datosFacturacion: { email: 'guardado' } }),
        'carritoService.getCarritoPublicId': (c) => c?._id || '',
        ...externos,
      },
    });
    const errores = [];
    const modal = () => hijos(m.arbol(), (p) => typeof p.onContinue === 'function')[0];
    const pagar = () => hijos(m.arbol(), (p) => p.children === 'Proceder al Pago')[0].onClick();
    const paso = async (t, fn) => {
      m.traza.push(['--', t]);
      try { await fn(); } catch (e) { errores.push(`${t}: ${e.message}`); }
      await m.asentar();
      const x = modal();
      m.traza.push(['modal', x.open, JSON.parse(JSON.stringify(x.initialData ?? null)), x.persistDraft]);
    };
    await m.asentar();
    await pasos(paso, { pagar, modal });
    m.desmontar();
    salida[nombre] = { traza: m.traza, errores };
  };
  const pagarUnaVez = async (paso, c) => paso('pagar', c.pagar);
  await correr('invitado generador', { externos: { 'generadorEnlaceVentasFlow.hydrateGeneradorEnlaceVentasAttribution': () => Promise.resolve(true) }, pasos: pagarUnaVez });
  await correr('invitado falla la atribucion', { externos: { 'generadorEnlaceVentasFlow.hydrateGeneradorEnlaceVentasAttribution': () => Promise.reject(new Error('atr')) }, pasos: pagarUnaVez });
  await correr('invitado va a login', { pasos: pagarUnaVez });
  await correr('invitado sin flujo', { externos: { 'checkoutLoginFlowService.beginCheckoutLoginFlow': () => null }, pasos: pagarUnaVez });
  for (const dismiss of ['cancel', 'close', undefined]) {
    await correr(`invitado descarta ${dismiss}`, { externos: { 'sweetalert.swalFire': () => Promise.resolve({ isDismissed: true, dismiss }) }, pasos: pagarUnaVez });
  }
  const user = { _id: 'u1' };
  await correr('usuario con tercero', { user, pasos: pagarUnaVez });
  await correr('usuario con tercero sin carrito', { user, backendCartId: null, pasos: pagarUnaVez });
  for (const [nombre, contexto] of [['con sugeridos', { existeTercero: false, datosSugeridos: { email: 's' } }], ['sin datos', { existeTercero: true }]]) {
    await correr(`usuario ${nombre}`, { user, externos: { 'terceroService.default.obtenerMiContextoFacturacion': () => Promise.resolve(contexto) }, pasos: pagarUnaVez });
  }
  for (const [nombre, error] of [['Error', new Error('[401] sin sesion')], ['texto', 'x']]) {
    await correr(`usuario falla ${nombre}`, { user, externos: { 'terceroService.default.obtenerMiContextoFacturacion': () => Promise.reject(error) }, pasos: pagarUnaVez });
  }
  const continuar = (datos) => async (paso, c) => {
    await paso('abrir', () => c.modal().onOpenChange(true));
    await paso('continuar', () => c.modal().onContinue(datos));
  };
  const datos = { email: 'z', esTerceroAlterno: true };
  await correr('guarda facturacion', { pasos: continuar(datos) });
  await correr('guarda sin carrito', { backendCartId: null, pasos: continuar(datos) });
  await correr('guarda respuesta vacia', { externos: { 'carritoService.default.guardarDatosFacturacion': () => Promise.resolve({}) }, pasos: continuar(datos) });
  await correr('no hay carrito', { backendCartId: null, externos: { ensure: () => Promise.resolve(null) }, pasos: continuar(datos) });
  await correr('ensure falla', { backendCartId: null, externos: { ensure: () => Promise.reject('texto') }, pasos: continuar(datos) });
  await correr('guardar falla', { externos: { 'carritoService.default.guardarDatosFacturacion': () => Promise.reject(new Error('[401] x')) }, pasos: continuar(datos) });
  return salida;
}
