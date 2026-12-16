/** DTO minimo de aviso. Nunca se muestra texto de negocio enviado por otro usuario. */
export interface EventoNotificableRealtime {
  eventId?: string;
  scopes?: string[];
  method?: string;
  resource?: string;
}

const MENSAJES: Record<string, string> = {
  'parametrizacion:invalidada': 'Parametrización actualizada.',
  'inventario:invalidado': 'Inventario actualizado.',
  'devolucion-compra:actualizada': 'Devolución de compra actualizada.',
  'nota-compra:actualizada': 'Nota de compra actualizada.',
  'dian-config:invalidada': 'Configuración DIAN actualizada.',
  'dian:alerta-resolucion': 'Hay una nueva alerta de resolución DIAN.',
  'gobernanza:invalidada': 'Gobernanza actualizada.',
  'pedidos-aprobados:invalidado': 'Pedidos actualizados.',
  'herencia-global:invalidada': 'Herencia global actualizada.',
  'corporativo:invalidado': 'Configuración corporativa actualizada.',
  'niveles-referido:invalidado': 'Niveles de referidos actualizados.',
  'pagos-membresia:invalidado': 'Pagos de membresía actualizados.',
  'membresia:invalidada': 'Membresía actualizada.',
  'comisiones:invalidado': 'Comisiones actualizadas.',
  'usuarios-afiliados:invalidado': 'Usuarios afiliados actualizados.',
  'dominios:invalidados': 'Dominios actualizados.',
  'captcha:actualizado': 'Configuración del captcha actualizada.',
  'claves-sistema:invalidadas': 'Claves del sistema actualizadas.',
  'whatsapp:invalidado': 'WhatsApp actualizado.',
  'asientos-contables:invalidado': 'Asientos contables actualizados.',
  'catalogo-bancos:invalidado': 'Catálogo de bancos actualizado.',
  'recuperacion-alta:invalidada': 'Recuperación de altas actualizada.',
  'api-consumos:invalidados': 'Vinculaciones de APIs actualizadas.',
  'auditoria-crud:invalidada': 'Auditoría actualizada.',
  'formulario-bloqueo-actualizado': 'Disponibilidad del formulario actualizada.',
  'entorno:aviso': 'Hay un nuevo aviso del entorno.',
  'deployment-version': 'Versión del sistema actualizada.',
};

/** Elige mensajes por contrato de dominio, con prioridad para configuracion de devoluciones y alcance. */
export function mensajeEventoRealtime(nombre: string, evento: EventoNotificableRealtime = {}): string | null {
  if (!MENSAJES[nombre] || evento.method === 'RECONNECT') return null;
  if (evento.resource === 'devoluciones-compra-config') return 'Configuración de devoluciones de compra actualizada.';
  if (evento.scopes?.includes('reglas-ventas')) return 'Reglas de venta y alcance de tenants actualizados.';
  if (evento.scopes?.includes('imagenes-productos')) return 'Estados de imágenes y relaciones de venta actualizados.';
  return MENSAJES[nombre];
}

const GOBERNANZA_AVISADA_KEY = 'mabs:realtime:gobernanza-avisada';
let gobernanzaAvisada = false;

/** Reserva un único aviso por pestaña, incluso al recargar o recrear el socket. */
function reservarAvisoGobernanza(): boolean {
  if (gobernanzaAvisada) return false;
  try {
    if (sessionStorage.getItem(GOBERNANZA_AVISADA_KEY) === '1') return false;
    sessionStorage.setItem(GOBERNANZA_AVISADA_KEY, '1');
  } catch {
    // Si el navegador bloquea almacenamiento, la memoria evita repeticiones durante esta carga.
  }
  gobernanzaAvisada = true;
  return true;
}

/**
 * Fabrica un notificador por conexion con memoria acotada de eventId. Gobernanza avisa una vez por pestaña;
 * una retransmision del mismo evento no duplica el toast. No abre sockets ni recarga datos.
 */
export function crearNotificadorEventosRealtime(notificar: (mensaje: string, id?: string) => void) {
  const vistos = new Set<string>();
  return (nombre: string, valor: unknown): boolean => {
    const evento = valor && typeof valor === 'object' ? valor as EventoNotificableRealtime : {};
    const mensaje = mensajeEventoRealtime(nombre, evento);
    if (!mensaje) return false;
    const id = typeof evento.eventId === 'string' ? evento.eventId : '';
    if (id && vistos.has(id)) return false;
    // Solo se silencia el toast; los listeners de actualización siguen procesando cada evento.
    if (nombre === 'gobernanza:invalidada' && !reservarAvisoGobernanza()) return false;
    if (id) {
      vistos.add(id);
      if (vistos.size > 1000) vistos.delete(vistos.values().next().value!);
    }
    notificar(mensaje, id || undefined);
    return true;
  };
}
