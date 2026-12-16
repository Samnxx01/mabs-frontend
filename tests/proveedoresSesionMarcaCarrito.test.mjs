// Fija los efectos de AuthProvider, BrandingProvider y CartProvider tras mover listeners y almacenamiento a
// hooks y services. Los proveedores y sus hooks se ejecutan de verdad; red, sockets y navegador son simulados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, escenariosAuth, escenariosBranding, escenariosCarrito, escenariosCheckoutCarrito } from './helpers/escenariosProveedores.mjs';

const silenciar = async (fn) => {
  const { warn, error } = console;
  console.warn = () => {}; console.error = () => {};
  try { return await fn(); } finally { Object.assign(console, { warn, error }); }
};
const tipos = (traza) => traza.map((p) => p[0]);
const tramo = (traza, desde, hasta) => {
  const a = traza.findIndex((p) => p[0] === '--' && p[1] === desde);
  const b = hasta ? traza.findIndex((p) => p[0] === '--' && p[1] === hasta) : traza.length;
  return traza.slice(a + 1, b);
};
const posicion = (traza, tipo, dato) => traza.findIndex((p) => p[0] === tipo && (dato === undefined || p[1] === dato));

test('AuthProvider: sesión guardada, listeners y recarga por herencia', async () => {
  const r = await silenciar(async () => escenariosAuth(await cargar('AuthProvider')));

  assert.deepEqual([r['sin token'].token, r['sin token'].usuario, r['sin token'].cargando], [null, null, false]);
  assert.ok(posicion(r['sin token'].traza, 'local.remove', 'user') >= 0);

  const recarga = r['cambia la herencia y recarga'].traza;
  assert.equal(tipos(recarga).filter((t) => t === 'window.recargar').length, 1);
  assert.ok(posicion(recarga, 'sesion.set', 'mabs_recarga_herencia') < posicion(recarga, 'window.recargar'));
  for (const nombre of ['sesion sin cambio de herencia', 'cambia la herencia ya recargada', 'herencia con sessionStorage roto']) {
    assert.ok(!tipos(r[nombre].traza).includes('window.recargar'), nombre);
  }

  for (const nombre of ['401 cierra la sesion', '401 en el mensaje']) {
    assert.deepEqual([r[nombre].token, r[nombre].usuario, r[nombre].local.user], [null, null, undefined], nombre);
    assert.ok(posicion(r[nombre].traza, 'window.emitir', 'mabs-auth-changed') >= 0, nombre);
  }
  assert.equal(r['otro error no cierra'].token, 'tk');

  const eventos = r['eventos de foco y almacenamiento'].traza;
  const registrados = eventos.filter((p) => /\.on$/.test(p[0])).map((p) => `${p[0]}:${p[1]}`);
  assert.deepEqual(registrados, ['window.on:focus', 'document.on:visibilitychange', 'window.on:storage', 'window.on:mabs-auth-changed']);
  assert.deepEqual(tramo(eventos, 'storage otra', 'storage token'), []);
  for (const [desde, hasta] of [['storage token', 'storage mabs_sesion'], ['storage null', 'evento local'], ['canal', 'usuario corrupto']]) {
    const t = tramo(eventos, desde, hasta);
    assert.ok(posicion(t, 'routeService.clearSessionCaches') < posicion(t, 'socket.conectarSocket'), desde);
  }
  const corrupto = tramo(eventos, 'usuario corrupto', 'sin token');
  assert.ok(posicion(corrupto, 'local.remove', 'user') >= 0);
  assert.ok(posicion(corrupto, 'socket.conectarSocket') < 0);
  // Al desmontar se retiran exactamente los mismos listeners y se cierra el canal.
  const fin = tramo(eventos, 'desmontar');
  const retirados = fin.filter((p) => /\.off$/.test(p[0])).slice(0, 4);
  assert.deepEqual(retirados.map((p) => [`${p[0]}:${p[1]}`, p[2]]).sort(), [
    ['document.off:visibilitychange', true], ['window.off:focus', true],
    ['window.off:mabs-auth-changed', true], ['window.off:storage', true],
  ]);
  assert.ok(tipos(fin).includes('canal.cerrar'));

  const login = r['login con token'].traza;
  assert.ok(posicion(login, 'local.set', 'user') < posicion(login, 'sesionService.guardarSesion'), 'usuario antes que token');
  assert.ok(posicion(login, 'canal.enviar') > posicion(login, 'socket.conectarSocket'));
  assert.equal(r['logout con fallo'].local.user, undefined);
  const guardados = r['sincroniza perfil'].traza.filter((p) => p[0] === 'local.set' && p[1] === 'user').map((p) => JSON.parse(p[2]));
  const sincronizado = guardados.find((u) => u.nombre === 'Beto');
  assert.deepEqual([sincronizado.perfil.id, sincronizado.perfil.cc, sincronizado.telefono], ['p2', '99', '300']);
  // La consulta forzada posterior vuelve a mandar lo del servidor.
  assert.equal(r['sincroniza perfil'].usuario.nombre, 'Ana María');
});

test('BrandingProvider: listeners, socket de paleta, observador y limpieza', async () => {
  const r = await silenciar(async () => escenariosBranding(await cargar('BrandingProvider')));
  const t = r['branding con rutas'].traza;
  assert.equal(t.filter((p) => p[0] === 'socket.on').length, 1, 'un solo enganche aunque el temporizador repita');
  assert.deepEqual(t.find((p) => p[0] === 'socket.off'), ['socket.off', 'paleta-colores-actualizada', true]);
  assert.deepEqual(tramo(t, 'paleta vacia', 'paleta'), []);
  assert.ok(t.some((p) => p[0] === 'estilo.poner' && p[1] === '--button-radius' && p[2] === '9px'), 'override de ruta');
  assert.ok(!tramo(t, 'mismo token', 'sin token').some((p) => p[0] === 'brandingWidget.obtenerBrandingPublico'), 'sin recarga');
  assert.ok(tramo(t, 'sin token').some((p) => p[0] === 'brandingWidget.obtenerBrandingPublico'));
  assert.deepEqual(r['branding con rutas'].estilos, [], 'al desmontar no quedan variables');
  assert.ok(r['branding falla y paleta falla sin cache'].traza.some((p) => p[0] === 'ColorUtils.aplicarPaletaEnApp'));
});

test('CartProvider: cachés locales, evento de carrito ajustado y vaciado', async () => {
  const r = await silenciar(async () => escenariosCarrito(await cargar('CartProvider')));
  const t = r.operaciones.traza;
  assert.ok(tramo(t, 'evento ajustado', 'asegurar').some((p) => p[0] === 'carritoService.default.sincronizar'));
  assert.deepEqual(r.operaciones.errores, ['eliminar inexistente: No se encontró el ítem en el carrito. Recarga la página e intenta de nuevo.']);
  assert.equal(JSON.parse(r.operaciones.local.cart_images).p5, 'b.png');
  assert.equal(r.operaciones.resumen.shipping, 15000);
  for (const nombre of ['vaciar sin carrito remoto', 'vaciar carrito cerrado', 'vaciar con 404']) {
    assert.equal(r[nombre].local.cart_colors, undefined, nombre);
    assert.equal(r[nombre].items.length, 0, nombre);
  }
  assert.equal(r['sin carrito'].id, null);
  assert.deepEqual(r['almacenamiento corrupto'].errores, []);
});

test('AuthProvider: respuestas atrasadas no reviven una sesión cerrada', async () => {
  const r = await silenciar(async () => escenariosAuth(await cargar('AuthProvider')));
  for (const nombre of ['respuesta tardia tras logout', '401 tardio tras logout']) {
    assert.deepEqual([r[nombre].token, r[nombre].usuario, r[nombre].local.user], [null, null, undefined], nombre);
    assert.equal(r[nombre].traza.filter((p) => p[0] === 'window.emitir').length, 1, nombre);
  }
  assert.equal(r['consulta en curso se comparte'].traza.filter((p) => p[0] === 'authService.getCurrentSession').length, 1);
  assert.ok(!r['logout sin token'].traza.some((p) => p[0] === 'authService.logout'));
  assert.equal(r['logout con 401'].local.user, undefined);
  assert.ok(!r['socket ya conectado'].traza.some((p) => p[0] === 'socket.conectarSocket'));
});

test('CartProvider: la línea heredada multicolor se reparte en líneas por tono', async () => {
  const r = await silenciar(async () => escenariosCarrito(await cargar('CartProvider')));
  const reparto = tramo(r['linea heredada'].traza, 'reparte', 'baja un tono');
  assert.deepEqual(
    reparto.filter((p) => /eliminarItem|agregarItem/.test(p[0])).map((p) => [p[0].split('.').pop(), p[3] ?? null]),
    [['eliminarItem', null], ['agregarItem', 1], ['agregarItem', 4]],
  );
});

test('Carrito: flujo a checkout y datos de facturación', async () => {
  const r = await silenciar(async () => escenariosCheckoutCarrito(await cargar('Carrito')));
  const llamada = (nombre, tipo) => r[nombre].traza.find((p) => p[0] === tipo);
  // El flujo vigente conserva el destinatario alterno explicito y primero abre la confirmacion fiscal.
  assert.equal(llamada('guarda facturacion', 'carritoService.default.guardarDatosFacturacion')[2].esTerceroAlterno, true);
  assert.equal(r['usuario con tercero'].traza.filter((p) => p[0] === 'modal').at(-1)[1], true);
  assert.ok(!llamada('usuario con tercero', 'checkoutSessionCache.persistCheckoutFacturacionHandoff'));
  assert.ok(!llamada('usuario con tercero sin carrito', 'checkoutSessionCache.persistCarritoIdPago'));
  assert.equal(llamada('guarda respuesta vacia', 'checkoutSessionCache.persistCarritoIdPago')[1], 'c1');
  assert.equal(llamada('invitado va a login', 'navigate')[1], '/login');
  assert.equal(llamada('no hay carrito', 'toast.error')[1], 'No se encontró el carrito para guardar la facturación.');
  assert.equal(llamada('usuario falla texto', 'toast.error')[1], 'No se pudo validar el tercero del usuario.');
});
