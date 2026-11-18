import type { Socket } from 'socket.io-client';
import type { ComisionesInvalidadasEvent, CorporativoInvalidadoEvent, GobernanzaInvalidadaEvent, InventarioInvalidadoEvent, MembresiaInvalidadaEvent, NivelesReferidoInvalidadoEvent, PagosMembresiaInvalidadoEvent, PedidosAprobadosInvalidadoEvent } from './realtimeEventTypes';

export const PARAMETRIZACION_SOCKET_EVENT = 'parametrizacion:invalidada';
export const PARAMETRIZACION_BROWSER_EVENT = 'mabs:parametrizacion-invalidada';
export const INVENTARIO_SOCKET_EVENT = 'inventario:invalidado';
export const INVENTARIO_BROWSER_EVENT = 'mabs:inventario-invalidado';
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
export const AUDITORIA_CRUD_SOCKET_EVENT = 'auditoria-crud:invalidada';
export const AUDITORIA_CRUD_BROWSER_EVENT = 'mabs:auditoria-crud-invalidada';
const DEPLOYMENT_SOCKET_EVENT = 'deployment-version';
const DEPLOYMENT_STORAGE_KEY = 'mabs:deployment-version';
export const DEPLOYMENT_UPDATE_BROWSER_EVENT = 'mabs:deployment-update-available';

interface DeploymentVersionEvent {
  version: string;
  versionCorta?: string;
  servicio?: string;
  iniciadoEn?: string;
}

export const observarDatosRealtime = (socket: Socket): void => {
  let conectadoUnaVez = false;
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
      // Tras una reconexión pudo perderse un cambio de comisiones: el dashboard de referidos vuelve a consultar.
      window.dispatchEvent(new CustomEvent<ComisionesInvalidadasEvent>(COMISIONES_BROWSER_EVENT, {
        detail: { eventId: `reconnect-${Date.now()}`, occurredAt: new Date().toISOString(), scopes: ['comisiones', 'referidos'], method: 'RECONNECT', resource: 'socket', changedBy: null },
      }));
    }
    conectadoUnaVez = true;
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
