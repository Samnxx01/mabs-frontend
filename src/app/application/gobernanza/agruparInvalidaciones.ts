interface Aviso {
  scopes: string[];
}

type Programar = (tarea: () => void) => () => void;

/** Conserva los metadatos del último aviso y reúne los ámbitos de la ráfaga. */
export function agruparInvalidaciones<T extends Aviso>(
  recibir: (aviso: T) => void,
  programar: Programar,
  interesados: readonly string[] = [],
) {
  let pendiente: T | undefined;
  let cancelar: (() => void) | undefined;
  function entregar() {
    const aviso = pendiente;
    pendiente = undefined;
    cancelar = undefined;
    if (aviso) recibir(aviso);
  }
  return {
    agregar(aviso: T) {
      if (interesados.length && !aviso.scopes.some(s => interesados.includes(s))) return;
      pendiente = pendiente
        ? { ...aviso, scopes: [...new Set([...pendiente.scopes, ...aviso.scopes])] }
        : aviso;
      cancelar?.();
      cancelar = programar(entregar);
    },
    cancelar() {
      cancelar?.();
      cancelar = undefined;
      pendiente = undefined;
    },
  };
}
