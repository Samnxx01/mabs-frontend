import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarTsPuro } from './helpers/montarHookPuro.mjs';

const seleccion = cargarTsPuro(new URL('../src/app/services/seleccionAlcanceFormulario.ts', import.meta.url));
const avisos = cargarTsPuro(new URL('../src/app/realtime/notificacionesRealtime.ts', import.meta.url));

test('el propietario permanece incluido aunque se intente desmarcarlo', () => {
  const resultado = seleccion.marcarDestinoAlcance({ tenantIds: ['otro'] }, 'propietario', 'propietario', false);
  assert.ok(resultado.tenantIds.includes('propietario'));
  assert.ok(resultado.tenantIds.includes('otro'));
});

test('sin capacidad del servidor el payload no incluye parametrizacion de alcance', () => {
  const resultado = seleccion.prepararPayloadAlcance({ tenantId: 'original', nombre: 'Prueba',
    tenantPropietarioId: 'suplantado', tenantIds: ['ajeno'] }, { puedeParametrizar: false, tenantId: 'actual' });
  assert.equal(resultado.tenantPropietarioId, undefined);
  assert.equal(resultado.tenantIds, undefined);
  assert.equal(resultado.tenantId, 'original');
});

test('la capacidad permite elegir un propietario distinto del tenant original', () => {
  const resultado = seleccion.prepararPayloadAlcance({ tenantId: 'original', tenantPropietarioId: 'nuevo', tenantIds: ['destino'] },
    { puedeParametrizar: true, tenantId: 'actual' });
  assert.equal(resultado.tenantId, 'original');
  assert.equal(resultado.tenantPropietarioId, 'nuevo');
  assert.ok(resultado.tenantIds.includes('destino'));
});

test('cada evento distinto genera toast y retransmitir el mismo eventId no lo duplica', () => {
  const recibidos = [], notificar = avisos.crearNotificadorEventosRealtime((mensaje, id) => recibidos.push({ mensaje, id }));
  const evento = { eventId: '1', resource: 'devoluciones-compra-config', scopes: ['devoluciones-compra'] };
  assert.equal(notificar('inventario:invalidado', evento), true);
  assert.equal(notificar('inventario:invalidado', evento), false);
  assert.equal(notificar('inventario:invalidado', { ...evento, eventId: '2' }), true);
  assert.equal(recibidos.length, 2);
  assert.match(recibidos[0].mensaje, /devoluciones de compra/);
});

test('reconexion y eventos de transporte no simulan una escritura exitosa', () => {
  const recibidos = [], notificar = avisos.crearNotificadorEventosRealtime(mensaje => recibidos.push(mensaje));
  assert.equal(notificar('inventario:invalidado', { method: 'RECONNECT' }), false);
  assert.equal(notificar('connect', {}), false);
  assert.equal(recibidos.length, 0);
});

test('gobernanza avisa una vez aunque cambie el evento, el socket o se recargue la página', () => {
  const mensajes = [], memoria = new Map();
  const sessionStorage = { getItem: key => memoria.get(key), setItem: (key, value) => memoria.set(key, value) };
  const cargar = () => cargarTsPuro(new URL('../src/app/realtime/notificacionesRealtime.ts', import.meta.url), {}, { sessionStorage });
  const modulo = cargar();
  const crear = servicio => servicio.crearNotificadorEventosRealtime(mensaje => mensajes.push(mensaje));
  const notificar = crear(modulo);
  assert.equal(notificar('gobernanza:invalidada', { method: 'RECONNECT' }), false);
  assert.equal(notificar('gobernanza:invalidada', { eventId: 'primero' }), true);
  assert.equal(notificar('gobernanza:invalidada', { eventId: 'segundo' }), false);
  assert.equal(crear(modulo)('gobernanza:invalidada', {}), false);
  assert.equal(crear(cargar())('gobernanza:invalidada', { eventId: 'tras-recarga' }), false);
  assert.equal(mensajes.length, 1);
});

test('socket real del frontend reenvia la configuracion de devoluciones y notifica sin duplicar listeners', () => {
  const mensajes = [], ventana = new EventTarget(), handlers = new Map(), observadores = [];
  const bancos = cargarTsPuro(new URL('../src/app/realtime/bancosRealtimeEvents.ts', import.meta.url));
  const altas = cargarTsPuro(new URL('../src/app/realtime/recuperacionAltaEvents.ts', import.meta.url));
  const puente = cargarTsPuro(new URL('../src/app/realtime/dataRealtime.ts', import.meta.url), {
    'react-toastify': { toast: { info: mensaje => mensajes.push(mensaje) } },
    './notificacionesRealtime': avisos,
    './bancosRealtimeEvents': bancos,
    './recuperacionAltaEvents': altas,
  }, { window: ventana, CustomEvent, console });
  const socket = {
    on: (nombre, callback) => { if (!handlers.has(nombre)) handlers.set(nombre, []); handlers.get(nombre).push(callback); },
    onAny: callback => observadores.push(callback),
  };
  puente.observarDatosRealtime(socket); puente.observarDatosRealtime(socket);
  assert.equal(observadores.length, 1);
  assert.equal(handlers.get('inventario:invalidado').length, 1);
  let recibidos = 0;
  ventana.addEventListener(puente.INVENTARIO_BROWSER_EVENT, () => recibidos++);
  const evento = { eventId: 'devolucion-config-1', scopes: ['devoluciones-compra'], resource: 'devoluciones-compra-config' };
  const emitir = () => {
    observadores.forEach(callback => callback('inventario:invalidado', evento));
    handlers.get('inventario:invalidado').forEach(callback => callback(evento));
  };
  emitir(); emitir();
  assert.equal(recibidos, 2);
  assert.equal(mensajes.length, 1);
  assert.match(mensajes[0], /Configuración de devoluciones de compra/);
});
