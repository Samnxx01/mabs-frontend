import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';

/** Tipos, constantes y utilidades de VinculacionesAutomaticasButton, separados del componente y de su hook. */
export const CLAVE_VISTO = 'mabs_vinculaciones_vistas_hasta';

export const MAXIMO_EN_LISTA = 50;

export const AVISO_MS = 8000;


export const leerVisto = (): number => {
  try {
    return Number(localStorage.getItem(CLAVE_VISTO)) || 0;
  } catch {
    return 0;
  }
};


export const guardarVisto = (marca: number): void => {
  try {
    localStorage.setItem(CLAVE_VISTO, String(marca));
  } catch {
    /* almacenamiento no disponible */
  }
};

// Descartar solo oculta la notificación en este navegador: el registro de auditoría es inmutable y no se borra.

export const CLAVE_DESCARTADAS = 'mabs_vinculaciones_descartadas';

export const MAXIMO_DESCARTADAS = 500;


export const leerDescartadas = (): Set<string> => {
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE_DESCARTADAS) || '[]');
    return new Set(Array.isArray(crudo) ? crudo.map(String) : []);
  } catch {
    return new Set();
  }
};


export const guardarDescartadas = (ids: Set<string>): void => {
  try {
    localStorage.setItem(CLAVE_DESCARTADAS, JSON.stringify([...ids].slice(-MAXIMO_DESCARTADAS)));
  } catch {
    /* almacenamiento no disponible */
  }
};

// Hora de Colombia (zona del backend), no la del navegador.

export const formatearFecha = (valor: string): string => {
  const texto = formatearFechaHoraColombia(valor);
  return texto === '—' ? '' : texto;
};

/**
 * Campana del navbar (solo DIOS): muestra las APIs que se vincularon solas a su vista. Se actualiza en vivo por
 * socket; el contador cuenta las que llegaron después de la última vez que se abrió el panel.
 */
