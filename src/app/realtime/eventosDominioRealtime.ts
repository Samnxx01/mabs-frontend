/**
 * Eventos de dominio que el backend emite (`infrastructure/sockets/realtimeDataSocket.js`) como señales de
 * invalidación. Aquí solo se traducen a eventos de ventana: ninguna pantalla toca el socket directamente.
 * Sumar un evento nuevo es agregar una fila a `EVENTOS_DOMINIO` (abierto a extensión, cerrado a modificación).
 * EN: Table-driven bridge from backend invalidation signals to window events.
 */
import type { Socket } from 'socket.io-client';

/** Relación entre el nombre del evento en el socket (clave interna) y el evento de ventana que lo repite. */
export const EVENTOS_DOMINIO = {
  accionesRol: { socket: 'acciones-rol:invalidado', browser: 'mabs:acciones-rol-invalidado' },
  /** Aviso privado a la cajera: su autorización remota fue aprobada o rechazada (reconsulta el estado). */
  autorizacionCaja: { socket: 'autorizacion-caja:resuelta', browser: 'mabs:autorizacion-caja-resuelta' },
  catalogoTenant: { socket: 'catalogo-tenant:invalidado', browser: 'mabs:catalogo-tenant-invalidado' },
  catalogosPerfil: { socket: 'catalogos-perfil:invalidado', browser: 'mabs:catalogos-perfil-invalidado' },
  codigosDescuento: { socket: 'codigos-descuento:invalidado', browser: 'mabs:codigos-descuento-invalidado' },
  cuentasBancarias: { socket: 'cuentas-bancarias:invalidado', browser: 'mabs:cuentas-bancarias-invalidado' },
  dianTransmision: { socket: 'dian:transmision-invalidada', browser: 'mabs:dian-transmision-invalidada' },
  direccionPerfil: { socket: 'direccion-perfil:invalidada', browser: 'mabs:direccion-perfil-invalidada' },
  documentacionModelos: { socket: 'documentacion-modelos:invalidada', browser: 'mabs:documentacion-modelos-invalidada' },
  documentosUsuario: { socket: 'documentos-usuario:invalidado', browser: 'mabs:documentos-usuario-invalidado' },
  empleadosGlobal: { socket: 'empleados-global:invalidado', browser: 'mabs:empleados-global-invalidado' },
  estadoHealth: { socket: 'health:estado-actualizado', browser: 'mabs:health-estado-actualizado' },
  imagenPerfil: { socket: 'imagen-perfil:invalidada', browser: 'mabs:imagen-perfil-invalidada' },
  imagenesFondo: { socket: 'imagenes-fondo:invalidado', browser: 'mabs:imagenes-fondo-invalidado' },
  modeloNegocio: { socket: 'modelo-negocio-actualizado', browser: 'mabs:modelo-negocio-actualizado' },
  modosAutorizacionRol: { socket: 'modos-autorizacion-rol:invalidado', browser: 'mabs:modos-autorizacion-rol-invalidado' },
  nomina: { socket: 'nomina:invalidada', browser: 'mabs:nomina-invalidada' },
  perfilCliente: { socket: 'perfil-cliente:invalidado', browser: 'mabs:perfil-cliente-invalidado' },
  politicaCierreSesiones: { socket: 'politica-cierre-sesiones:invalidada', browser: 'mabs:politica-cierre-sesiones-invalidada' },
  reportesError: { socket: 'reportes-error:invalidado', browser: 'mabs:reportes-error-invalidado' },
  redesSociales: { socket: 'redes-sociales-actualizadas', browser: 'mabs:redes-sociales-actualizadas' },
  subaccionesRol: { socket: 'subacciones-rol:invalidado', browser: 'mabs:subacciones-rol-invalidado' },
  tenantDb: { socket: 'tenant-db:invalidado', browser: 'mabs:tenant-db-invalidado' },
  vigenciasAtribucion: { socket: 'vigencias-atribucion:invalidado', browser: 'mabs:vigencias-atribucion-invalidado' },
} as const;

export type EventoDominio = keyof typeof EVENTOS_DOMINIO;

/** Detalle que acompaña al evento de ventana; `reconexion` indica que pudo perderse un aviso y hay que reconsultar. */
export interface DetalleEventoDominio {
  scopes?: string[];
  reconexion?: boolean;
  [campo: string]: unknown;
}

/**
 * Suscribe el socket autenticado a todos los eventos de la tabla. Tras una reconexión repite cada aviso,
 * porque lo emitido mientras no había conexión no se vuelve a enviar.
 * @param socket Conexión autenticada única de la aplicación.
 */
export const observarEventosDominio = (socket: Socket): void => {
  const filas = Object.values(EVENTOS_DOMINIO);
  const avisar = (nombre: string, detalle: DetalleEventoDominio): void => {
    window.dispatchEvent(new CustomEvent<DetalleEventoDominio>(nombre, { detail: detalle }));
  };
  filas.forEach(({ socket: nombreSocket, browser }) => {
    socket.on(nombreSocket, (evento?: DetalleEventoDominio) => avisar(browser, evento ?? {}));
  });
  let conectadoUnaVez = false;
  socket.on('connect', () => {
    if (conectadoUnaVez) filas.forEach(({ browser }) => avisar(browser, { reconexion: true }));
    conectadoUnaVez = true;
  });
};
