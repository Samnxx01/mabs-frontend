import type { Socket } from 'socket.io-client';
import { toast } from 'react-toastify';
import { crearNotificadorEventosRealtime } from './notificacionesRealtime';
import { BANCOS_SOCKET_EVENT, BANCOS_BROWSER_EVENT } from './bancosRealtimeEvents';
import { RECUPERACION_ALTA_SOCKET_EVENT, RECUPERACION_ALTA_BROWSER_EVENT } from './recuperacionAltaEvents';
export { BANCOS_SOCKET_EVENT, BANCOS_BROWSER_EVENT } from './bancosRealtimeEvents';
import type { ComisionesInvalidadasEvent, CorporativoInvalidadoEvent, GobernanzaInvalidadaEvent, InventarioInvalidadoEvent, MembresiaInvalidadaEvent, NivelesReferidoInvalidadoEvent, PagosMembresiaInvalidadoEvent, PedidosAprobadosInvalidadoEvent } from './realtimeEventTypes';

export const PARAMETRIZACION_SOCKET_EVENT = 'parametrizacion:invalidada';
export const PARAMETRIZACION_BROWSER_EVENT = 'mabs:parametrizacion-invalidada';
export const INVENTARIO_SOCKET_EVENT = 'inventario:invalidado';
export const INVENTARIO_BROWSER_EVENT = 'mabs:inventario-invalidado';
// Diario contable de ventas y membresías (señal sin datos; solo llega a superusuarios).
export const ASIENTOS_SOCKET_EVENT = 'asientos-contables:invalidado';
export const ASIENTOS_BROWSER_EVENT = 'mabs:asientos-contables-invalidado';
export const GOBERNANZA_SOCKET_EVENT = 'gobernanza:invalidada';
export const GOBERNANZA_BROWSER_EVENT = 'mabs:gobernanza-invalidada';
export const PEDIDOS_APROBADOS_SOCKET_EVENT = 'pedidos-aprobados:invalidado';
export const PEDIDOS_APROBADOS_BROWSER_EVENT = 'mabs:pedidos-aprobados-invalidado';
export const HERENCIA_GLOBAL_SOCKET_EVENT = 'herencia-global:invalidada';
export const HERENCIA_GLOBAL_BROWSER_EVENT = 'mabs:herencia-global-invalidada';
export const CORPORATIVO_SOCKET_EVENT = 'corporativo:invalidado';
export const CORPORATIVO_BROWSER_EVENT = 'mabs:corporativo-invalidado';
export const NIVELES_REFERIDO_SOCKET_EVENT = 'niveles-referido:invalidado';
export const NIVELES_REFERIDO_BROWSER_EVENT = 'mabs:niveles-referido-invalidado';
export const PAGOS_MEMBRESIA_SOCKET_EVENT = 'pagos-membresia:invalidado';
export const PAGOS_MEMBRESIA_BROWSER_EVENT = 'mabs:pagos-membresia-invalidado';
export const MEMBRESIA_SOCKET_EVENT = 'membresia:invalidada';
export const MEMBRESIA_BROWSER_EVENT = 'mabs:membresia-invalidada';
export const COMISIONES_SOCKET_EVENT = 'comisiones:invalidado';
export const COMISIONES_BROWSER_EVENT = 'mabs:comisiones-invalidado';
// Guardia de dominios: el backend avisa (sin datos) que cambió apisdominios o apiconsumosfrontend.
// Usuarios CLIENTE/INVITADO: señal sin datos a quienes los administran.
export const USUARIOS_AFILIADOS_SOCKET_EVENT = 'usuarios-afiliados:invalidado';
export const USUARIOS_AFILIADOS_BROWSER_EVENT = 'mabs:usuarios-afiliados-invalidado';
export const DOMINIOS_SOCKET_EVENT = 'dominios:invalidados';
export const DOMINIOS_BROWSER_EVENT = 'mabs:dominios-invalidados';
// Interruptor del captcha y claves del sistema (señales sin datos).
export const CAPTCHA_SOCKET_EVENT = 'captcha:actualizado';
export const CAPTCHA_BROWSER_EVENT = 'mabs:captcha-actualizado';
export const CLAVES_SISTEMA_SOCKET_EVENT = 'claves-sistema:invalidadas';
export const CLAVES_SISTEMA_BROWSER_EVENT = 'mabs:claves-sistema-invalidadas';
// Mensajes de WhatsApp (señal sin datos).
export const WHATSAPP_SOCKET_EVENT = 'whatsapp:invalidado';
export const WHATSAPP_BROWSER_EVENT = 'mabs:whatsapp-invalidado';
// Diagnóstico de entorno del arranque del backend (producción/local contra apisdominios); solo llega a superusuarios.
export const ENTORNO_AVISO_SOCKET_EVENT = 'entorno:aviso';
export const ENTORNO_AVISO_BROWSER_EVENT = 'mabs:entorno-aviso';
// Bloqueo de formularios: el servidor avisa a todos cuando un formulario se toma, libera o desbloquea.
export const FORMULARIO_BLOQUEO_SOCKET_EVENT = 'formulario-bloqueo-actualizado';
export const FORMULARIO_BLOQUEO_BROWSER_EVENT = 'mabs:formulario-bloqueo-actualizado';
export const API_CONSUMOS_SOCKET_EVENT = 'api-consumos:invalidados';
export const API_CONSUMOS_BROWSER_EVENT = 'mabs:api-consumos-invalidados';
export const AUDITORIA_CRUD_SOCKET_EVENT = 'auditoria-crud:invalidada';
export const AUDITORIA_CRUD_BROWSER_EVENT = 'mabs:auditoria-crud-invalidada';
/** Módulo devolución de compras / notas / DIAN (§11.3): solo invalidan la caché del store por `scopes`/`id`. */
export const DEVOLUCION_COMPRA_SOCKET_EVENT = 'devolucion-compra:actualizada';
export const DEVOLUCION_COMPRA_BROWSER_EVENT = 'mabs:devolucion-compra-actualizada';
export const NOTA_COMPRA_SOCKET_EVENT = 'nota-compra:actualizada';
export const NOTA_COMPRA_BROWSER_EVENT = 'mabs:nota-compra-actualizada';
export const DIAN_CONFIG_SOCKET_EVENT = 'dian-config:invalidada';
export const DIAN_CONFIG_BROWSER_EVENT = 'mabs:dian-config-invalidada';
export const DIAN_ALERTA_SOCKET_EVENT = 'dian:alerta-resolucion';
export const DIAN_ALERTA_BROWSER_EVENT = 'mabs:dian-alerta-resolucion';
const DEPLOYMENT_SOCKET_EVENT = 'deployment-version';
const DEPLOYMENT_STORAGE_KEY = 'mabs:deployment-version';
export const DEPLOYMENT_UPDATE_BROWSER_EVENT = 'mabs:deployment-update-available';

interface DeploymentVersionEvent {
  version: string;
  versionCorta?: string;
  servicio?: string;
  iniciadoEn?: string;
}

const socketsObservados = new WeakSet<Socket>();
export const observarDatosRealtime = (socket: Socket): void => {
  // Una conexion mantiene un solo conjunto de listeners, incluso si varias pantallas usan realtime.
  if (socketsObservados.has(socket)) return;
  socketsObservados.add(socket);
  const notificar = crearNotificadorEventosRealtime((mensaje, eventId) => {
    toast.info(mensaje, eventId ? { toastId: `realtime-${eventId}` } : undefined);
  });
  socket.onAny?.((nombre, evento) => { notificar(nombre, evento); });
  let conectadoUnaVez = false;
  let reconectado = false;
  socket.on('connect', () => {
    if (conectadoUnaVez) {
      window.dispatchEvent(new CustomEvent(PARAMETRIZACION_BROWSER_EVENT, { detail: { scopes: ['*'] } }));
      window.dispatchEvent(new CustomEvent<InventarioInvalidadoEvent>(INVENTARIO_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['configuracion'], method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
      window.dispatchEvent(new CustomEvent<GobernanzaInvalidadaEvent>(GOBERNANZA_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['reglas', 'herencias', 'vistas', 'acciones', 'selects', 'jerarquiaRutas', 'jerarquiaUsuarios', 'usuariosTenant'], method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
      window.dispatchEvent(new CustomEvent<PedidosAprobadosInvalidadoEvent>(PEDIDOS_APROBADOS_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['pedidos', 'auditorias-pago', 'ventas-referenciadas'], method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
      window.dispatchEvent(new CustomEvent<PagosMembresiaInvalidadoEvent>(PAGOS_MEMBRESIA_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['pagos-membresia'], method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
      // Tras una reconexión se pudo perder un cambio de membresía: se vuelve a consultar.
      window.dispatchEvent(new CustomEvent<MembresiaInvalidadaEvent>(MEMBRESIA_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['mi-membresia'], method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
      window.dispatchEvent(new CustomEvent(USUARIOS_AFILIADOS_BROWSER_EVENT, { detail: { scopes: ['usuarios-afiliados'] } }));
      window.dispatchEvent(new CustomEvent(WHATSAPP_BROWSER_EVENT));
      window.dispatchEvent(new CustomEvent(ASIENTOS_BROWSER_EVENT));
      // Corporativo, niveles, herencia, auditoría, dominios, captcha y claves: el aviso perdido se compensa consultando.
      window.dispatchEvent(new CustomEvent<CorporativoInvalidadoEvent>(CORPORATIVO_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['representantes', 'sociedades', 'sectores', 'perfil', 'catalogos', 'contenedores'], method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
      window.dispatchEvent(new CustomEvent<NivelesReferidoInvalidadoEvent>(NIVELES_REFERIDO_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['niveles', 'alcance'], alcance: 'GLOBAL', method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
      [HERENCIA_GLOBAL_BROWSER_EVENT, AUDITORIA_CRUD_BROWSER_EVENT, CAPTCHA_BROWSER_EVENT, CLAVES_SISTEMA_BROWSER_EVENT].forEach((nombre) => {
        window.dispatchEvent(new CustomEvent(nombre));
      });
      [DOMINIOS_BROWSER_EVENT, API_CONSUMOS_BROWSER_EVENT].forEach((nombre) => {
        window.dispatchEvent(new CustomEvent(nombre, { detail: { scopes: ['dominios', 'api-consumos'] } }));
      });
      // Tras una reconexión pudo perderse un aviso de bloqueo de formularios.
      window.dispatchEvent(new CustomEvent(FORMULARIO_BLOQUEO_BROWSER_EVENT, { detail: { accion: 'RECONNECT' } }));
      // Tras una reconexión pudo perderse un cambio de comisiones: el dashboard de referidos vuelve a consultar.
      window.dispatchEvent(new CustomEvent<ComisionesInvalidadasEvent>(COMISIONES_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['comisiones', 'referidos'], method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
    }
    conectadoUnaVez = true;
  });
  // Tras reconectar se pudo perder un cambio: el store de compras descarta toda su caché (scope '*').
  socket.on('connect', () => {
    if (!reconectado) { reconectado = true; return; }
    [DEVOLUCION_COMPRA_BROWSER_EVENT, NOTA_COMPRA_BROWSER_EVENT, DIAN_CONFIG_BROWSER_EVENT, BANCOS_BROWSER_EVENT, RECUPERACION_ALTA_BROWSER_EVENT].forEach((nombre) => {
      window.dispatchEvent(new CustomEvent(nombre, { detail: { scopes: ['*'] } }));
    });
  });
  [
    [DEVOLUCION_COMPRA_SOCKET_EVENT, DEVOLUCION_COMPRA_BROWSER_EVENT],
    [NOTA_COMPRA_SOCKET_EVENT, NOTA_COMPRA_BROWSER_EVENT],
    [DIAN_CONFIG_SOCKET_EVENT, DIAN_CONFIG_BROWSER_EVENT],
    [DIAN_ALERTA_SOCKET_EVENT, DIAN_ALERTA_BROWSER_EVENT],
    [BANCOS_SOCKET_EVENT, BANCOS_BROWSER_EVENT],
    [RECUPERACION_ALTA_SOCKET_EVENT, RECUPERACION_ALTA_BROWSER_EVENT],
  ].forEach(([socketEvent, browserEvent]) => {
    socket.on(socketEvent, (evento: unknown) => {
      window.dispatchEvent(new CustomEvent(browserEvent, { detail: evento }));
    });
  });
  socket.on(COMISIONES_SOCKET_EVENT, (evento: ComisionesInvalidadasEvent) => {
    window.dispatchEvent(new CustomEvent<ComisionesInvalidadasEvent>(COMISIONES_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(PARAMETRIZACION_SOCKET_EVENT, (evento: { scopes?: string[] }) => {
    window.dispatchEvent(new CustomEvent(PARAMETRIZACION_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(INVENTARIO_SOCKET_EVENT, (evento: InventarioInvalidadoEvent) => {
    window.dispatchEvent(new CustomEvent<InventarioInvalidadoEvent>(INVENTARIO_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(ASIENTOS_SOCKET_EVENT, () => { window.dispatchEvent(new CustomEvent(ASIENTOS_BROWSER_EVENT)); });
  socket.on(GOBERNANZA_SOCKET_EVENT, (evento: GobernanzaInvalidadaEvent) => {
    window.dispatchEvent(new CustomEvent<GobernanzaInvalidadaEvent>(GOBERNANZA_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(PEDIDOS_APROBADOS_SOCKET_EVENT, (evento: PedidosAprobadosInvalidadoEvent) => {
    window.dispatchEvent(new CustomEvent<PedidosAprobadosInvalidadoEvent>(PEDIDOS_APROBADOS_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(HERENCIA_GLOBAL_SOCKET_EVENT, (evento: unknown) => {
    window.dispatchEvent(new CustomEvent(HERENCIA_GLOBAL_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(CORPORATIVO_SOCKET_EVENT, (evento: CorporativoInvalidadoEvent) => {
    window.dispatchEvent(new CustomEvent<CorporativoInvalidadoEvent>(CORPORATIVO_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(NIVELES_REFERIDO_SOCKET_EVENT, (evento: NivelesReferidoInvalidadoEvent) => {
    window.dispatchEvent(new CustomEvent<NivelesReferidoInvalidadoEvent>(NIVELES_REFERIDO_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(PAGOS_MEMBRESIA_SOCKET_EVENT, (evento: PagosMembresiaInvalidadoEvent) => {
    window.dispatchEvent(new CustomEvent<PagosMembresiaInvalidadoEvent>(PAGOS_MEMBRESIA_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(MEMBRESIA_SOCKET_EVENT, (evento: MembresiaInvalidadaEvent) => {
    window.dispatchEvent(new CustomEvent<MembresiaInvalidadaEvent>(MEMBRESIA_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(FORMULARIO_BLOQUEO_SOCKET_EVENT, (evento: unknown) => {
    window.dispatchEvent(new CustomEvent(FORMULARIO_BLOQUEO_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(USUARIOS_AFILIADOS_SOCKET_EVENT, (evento: unknown) => {
    window.dispatchEvent(new CustomEvent(USUARIOS_AFILIADOS_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(CAPTCHA_SOCKET_EVENT, () => { window.dispatchEvent(new CustomEvent(CAPTCHA_BROWSER_EVENT)); });
  socket.on(CLAVES_SISTEMA_SOCKET_EVENT, () => { window.dispatchEvent(new CustomEvent(CLAVES_SISTEMA_BROWSER_EVENT)); });
  socket.on(WHATSAPP_SOCKET_EVENT, () => { window.dispatchEvent(new CustomEvent(WHATSAPP_BROWSER_EVENT)); });
  socket.on(DOMINIOS_SOCKET_EVENT, (evento: unknown) => {
    window.dispatchEvent(new CustomEvent(DOMINIOS_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(ENTORNO_AVISO_SOCKET_EVENT, (evento: unknown) => {
    window.dispatchEvent(new CustomEvent(ENTORNO_AVISO_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(API_CONSUMOS_SOCKET_EVENT, (evento: unknown) => {
    window.dispatchEvent(new CustomEvent(API_CONSUMOS_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(AUDITORIA_CRUD_SOCKET_EVENT, (evento: unknown) => {
    window.dispatchEvent(new CustomEvent(AUDITORIA_CRUD_BROWSER_EVENT, { detail: evento }));
  });
  socket.on(DEPLOYMENT_SOCKET_EVENT, (despliegue: DeploymentVersionEvent) => {
    const incomingVersion = String(despliegue?.version || '').trim();
    if (!incomingVersion) return;

    const previousVersion = localStorage.getItem(DEPLOYMENT_STORAGE_KEY);
    localStorage.setItem(DEPLOYMENT_STORAGE_KEY, incomingVersion);
    if (!previousVersion || previousVersion === incomingVersion) return;

    window.dispatchEvent(new CustomEvent<DeploymentVersionEvent>(DEPLOYMENT_UPDATE_BROWSER_EVENT, {
      detail: despliegue,
    }));
  });
};
