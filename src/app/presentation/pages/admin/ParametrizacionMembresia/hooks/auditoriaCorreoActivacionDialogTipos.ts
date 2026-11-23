

/** Tipos, constantes y utilidades de AuditoriaCorreoActivacionDialog, separados del componente y de su hook. */
export const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


export const POR_PAGINA = 10;


export type EstadoCorreo = 'ENVIADO' | 'PENDIENTE' | 'ERROR';

export type FiltroEstado = '' | EstadoCorreo;


export type FilaAuditoria = {
  iud?: string | null;
  _id?: string | null;
  emailActivacionReenvios?: number;
  emailActivacionIntentos?: number;
  emailActivacionFinalizadoAt?: string | null;
  registroCompleto?: boolean;
  referenciaPersonalizada: string;
  emailCliente: string;
  monto?: number;
  moneda?: string;
  fechaActualizacion?: string;
  estadoCorreo: EstadoCorreo;
  emailActivacionEnviadoAt?: string | null;
  emailActivacionError?: string | null;
  emailActivacionOrigen?: string | null;
  emailActivacionEstadoEntrega?: string | null;
  emailActivacionEntregadoAt?: string | null;
  emailActivacionAbiertoAt?: string | null;
  emailActivacionMotivoEntrega?: string | null;
  emailActivacionEventos?: Array<{ evento: string; fecha: string; motivo?: string | null }>;
  membresia?: { fechaActivacion?: string | null; fechaVencimiento?: string | null };
  usuario?: { correo?: string; nombre_cliente?: string; verificado?: boolean };
};


export type Respuesta = {
  filas: FilaAuditoria[];
  total: number;
  totales: Record<EstadoCorreo, number>;
};


export const ETIQUETA: Record<EstadoCorreo, string> = { ENVIADO: 'Enviado', PENDIENTE: 'Pendiente', ERROR: 'Error' };

export const CLASE_ESTADO: Record<EstadoCorreo, string> = {
  ENVIADO: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  PENDIENTE: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  ERROR: 'bg-destructive/15 text-destructive border-destructive/30',
};

// Estado de entrega reportado por el webhook de Brevo; sin él, la fila muestra solo el estado del envío.

export const ETIQUETA_ENTREGA: Record<string, string> = {
  ENVIADO: 'Enviado',
  DIFERIDO: 'Diferido',
  ENTREGADO: 'Entregado',
  ABIERTO: 'Abierto',
  REBOTE_SUAVE: 'Rebote temporal',
  REBOTE: 'Rebotado',
  BLOQUEADO: 'Bloqueado',
  INVALIDO: 'Correo inválido',
  SPAM: 'Marcado spam',
  ERROR: 'Error',
};

export const CLASE_ENTREGA: Record<string, string> = {
  DIFERIDO: CLASE_ESTADO.PENDIENTE,
  ENTREGADO: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  ABIERTO: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
  REBOTE_SUAVE: CLASE_ESTADO.PENDIENTE,
};

export const ESTADOS_ENTREGA_CON_ERROR = ['REBOTE', 'BLOQUEADO', 'INVALIDO', 'SPAM', 'ERROR'];


export const ORIGEN: Record<string, string> = {
  LEGADO_VERIFICADO: 'dato anterior (cuenta verificada)',
  LEGADO_PENDIENTE: 'dato anterior (pendiente)',
  VERIFICADO_SIN_ENVIO: 'cuenta verificada antes del envío',
  REGISTRO_COMPLETADO_SIN_ENVIO: 'registro completado antes del envío',
};


export const fecha = (valor?: string | null) => {
  const date = valor ? new Date(valor) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString('es-CO', { timeZone: 'America/Bogota' }) : '—';
};


export const monto = (fila: FilaAuditoria) => {
  if (typeof fila.monto !== 'number') return '—';
  return `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(fila.monto / 100)} ${fila.moneda || ''}`.trim();
};


export type Props = { open: boolean; onClose: () => void };
