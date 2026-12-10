/**
 * Decide cuándo ofrecer «Recargar ahora»: un solo aviso cuando frontend y backend ya terminaron de desplegarse.
 * Si ambos cambiaron basta con que respondan igual unas pocas veces; si solo cambió uno se espera más, por si el
 * otro viene en camino. Es lógica pura, sin React.
 */
export interface MuestraDespliegue {
  /** buildId publicado en version.json; null si el frontend no respondió. */
  front: string | null;
  /** El backend respondió. */
  backDisponible: boolean;
  /** Versión del backend; null si no la informa. */
  back: string | null;
}

export interface EstadoCompuerta {
  /** Primera versión de backend vista en esta pestaña. */
  backInicial: string | null;
  anterior: string | null;
  repeticiones: number;
}

/** Lecturas iguales para avisar cuando ya cambiaron frontend y backend (≈1 minuto). */
export const LECTURAS_ESTABLES = 3;
/** Lecturas iguales para avisar cuando solo cambió uno de los dos (≈5 minutos esperando al otro). */
export const LECTURAS_UN_SOLO_LADO = 15;
/** Veces que, como máximo, se muestra el aviso de una misma versión (contando recargas y pestañas). */
export const MAXIMO_AVISOS = 2;

export interface RegistroAviso {
  clave: string;
  veces: number;
}

/** Dice si el aviso de la versión `clave` puede mostrarse y devuelve el registro a guardar. */
export function registrarAviso(
  registro: RegistroAviso | null,
  clave: string,
): { mostrar: boolean; registro: RegistroAviso } {
  const veces = registro?.clave === clave ? registro.veces : 0;
  if (veces >= MAXIMO_AVISOS) return { mostrar: false, registro: { clave, veces } };
  return { mostrar: true, registro: { clave, veces: veces + 1 } };
}

export const estadoInicialCompuerta = (): EstadoCompuerta => ({ backInicial: null, anterior: null, repeticiones: 0 });

export function evaluarDespliegue(
  estado: EstadoCompuerta,
  muestra: MuestraDespliegue,
  buildActual: string,
): { estado: EstadoCompuerta; hayCambio: boolean; listo: boolean; clave: string | null } {
  const backInicial = estado.backInicial ?? muestra.back;
  const frontCambio = Boolean(muestra.front && muestra.front !== buildActual);
  const backCambio = Boolean(muestra.back && backInicial && muestra.back !== backInicial);
  const disponible = Boolean(muestra.front) && muestra.backDisponible;
  // Si algo no responde, el conteo vuelve a cero: sigue habiendo un despliegue en curso.
  const huella = disponible ? `${muestra.front}|${muestra.back ?? ''}` : null;
  const repeticiones = huella ? (huella === estado.anterior ? estado.repeticiones + 1 : 1) : 0;
  const hayCambio = frontCambio || backCambio || (!disponible && estado.anterior !== null);

  return {
    estado: { backInicial, anterior: huella ?? (estado.anterior === null ? null : ''), repeticiones },
    hayCambio,
    clave: huella,
    listo: (frontCambio || backCambio)
      && repeticiones >= (frontCambio && backCambio ? LECTURAS_ESTABLES : LECTURAS_UN_SOLO_LADO),
  };
}
