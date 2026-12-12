/** De dónde lee hoy el backend una clave. El valor nunca viaja al navegador. */
export type OrigenClave = 'COLECCION' | 'ENTORNO' | 'SIN_CONFIGURAR';

export interface EstadoSincronizacion {
  realizada: boolean;
  veces: number;
  ultimaEl?: string | null;
  /** Claves que hoy siguen saliendo del .env. */
  pendientes: string[];
  puedeSincronizar: boolean;
  /** Catálogo de parámetros admitidos (solo la sincronización de URLs). */
  parametros?: string[];
}

export interface ClaveSistema {
  nombre: string;
  origen: OrigenClave;
  /** Existe en la colección. */
  parametrizada: boolean;
  /** Solo una clave activa reemplaza al .env. */
  estado: boolean;
  actualizadoEl?: string | null;
}

/** Resultado de activar o desactivar varias claves a la vez: las que cambiaron y las que no, con su motivo. */
export interface ResultadoEnBloque {
  cambiadas: string[];
  fallidas: { nombre: string; motivo: string }[];
}
