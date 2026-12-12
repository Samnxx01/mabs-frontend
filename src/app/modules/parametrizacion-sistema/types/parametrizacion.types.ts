/** Módulos sobre los que un dominio puede tener bypass; viajan al backend tal cual, en mayúsculas. */
export const BYPASS_OPCIONES = ['RUTAS', 'DOMINIOS', 'REFERIDOS', 'VENTAS', 'COMISIONES', 'ROLES_CORPORATIVOS'] as const;

/** Prefijo de la etiqueta de una URL parametrizada en apisdominios. */
export const PREFIJO_PARAMETRO = 'PARAMETRO-';

/** Fila de apisdominios tal como la entrega el backend. */
export interface Dominio {
  iud?: string;
  _id?: string;
  id?: string;
  etiquetas?: string;
  proovedor?: string;
  dominio?: string;
  estadoDominio?: boolean;
  /** El backend ocultó el valor (solo el DIOS raíz lo recibe). */
  valorOculto?: boolean;
  bypassDominios?: string[];
  [campo: string]: unknown;
}

export interface FormularioDominioDatos {
  etiquetas: string;
  proovedor: string;
  dominio: string;
  bypassDominios: string[];
}

/** Indica si la fila es una URL parametrizada. */
export const esParametro = (fila: Dominio): boolean =>
  String(fila.etiquetas ?? '').trim().toUpperCase().startsWith(PREFIJO_PARAMETRO);

/** Pestaña del panel de dominios. */
export type VistaDominios = 'parametros' | 'dominios';
