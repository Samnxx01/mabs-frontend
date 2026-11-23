

/** Tipos, constantes y utilidades de ReglasContablesParametrizacion, separados del componente y de su hook. */
export type ReglasContablesParametrizacionProps = {

  embedded?: boolean;

  saving?: boolean;

  onReglasActualizadas?: () => void;

  /** Vista resumida (usada en el modal de acceso rápido): oculta los botones de parametrización granular y "Agregar regla". */
  modoResumen?: boolean;

  /** Botón "Ir a parametrización completa", visible solo junto con `modoResumen`. */
  onIrACompleta?: () => void;

};




export const errorMessage = (error: unknown, fallback: string): string =>

  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
