/**
 * @module
 * Texto del aviso en vivo al dueño de un enlace (pipeline A = referidos, pipeline B = ventas).
 * Movido tal cual desde NotificacionesEnlaceReferido. Funciones puras.
 */

export type ActividadEnlace = {
  tipo: 'ENTRADA' | 'PAGO_APROBADO' | 'REGISTRO' | 'COMISION';
  pipeline: 'A' | 'B';
  linkCode?: string | null;
  referidoId?: string | null;
  monto?: number | null;
  generacion?: number | null;
  fecha: string;
};

const ORIGEN: Record<ActividadEnlace['pipeline'], string> = {
  A: 'enlace de referidos',
  B: 'generador de enlace de ventas',
};

const moneda = (valor: number): string =>
  valor.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

/** Mensaje según el tipo de actividad. */
export const mensajeDe = ({ tipo, pipeline, monto, generacion }: ActividadEnlace): string => {
  const origen = `${ORIGEN[pipeline]} (pipeline ${pipeline})`;
  switch (tipo) {
    case 'ENTRADA':
      return `Alguien abrió tu ${origen}.`;
    case 'PAGO_APROBADO':
      return `Se aprobó el pago de un referido de tu ${origen}.`;
    case 'REGISTRO':
      return `Un referido completó su registro (cambió su contraseña) con tu ${origen}.`;
    case 'COMISION':
      return `Se generó una comisión${monto ? ` de ${moneda(monto)}` : ''}${generacion ? ` (generación ${generacion})` : ''} por tu ${origen}.`;
    default:
      return `Hay novedades en tu ${origen}.`;
  }
};

/** Las comisiones y los pagos aprobados se anuncian como éxito; el resto, como información. */
export const esActividadDeExito = (actividad: ActividadEnlace): boolean =>
  actividad.tipo === 'COMISION' || actividad.tipo === 'PAGO_APROBADO';

/** Identificador del toast: evita repetir el mismo aviso. */
export const idAvisoEnlace = (actividad: ActividadEnlace): string =>
  `enlace-${actividad.tipo}-${actividad.pipeline}-${actividad.referidoId ?? actividad.fecha}`;
