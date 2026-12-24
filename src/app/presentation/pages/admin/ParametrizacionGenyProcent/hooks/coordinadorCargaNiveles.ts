/** Una carga por vista. Un aviso durante la lectura exige una nueva instantánea al terminar. */
export function crearCoordinadorNiveles(leer: (vigente: () => boolean) => Promise<void>) {
  let activo = false;
  let version = 0;
  let enCurso: Promise<void> | undefined;
  let pendiente = false;

  function activar() {
    activo = true;
    return () => {
      activo = false;
      version++;
      pendiente = false;
      enCurso = undefined;
    };
  }

  function cargar(): Promise<void> {
    if (!activo) return Promise.resolve();
    if (enCurso) {
      pendiente = true;
      return enCurso;
    }
    const ciclo = version;
    const vigente = () => activo && ciclo === version;
    async function ejecutar() {
      try {
        do {
          pendiente = false;
          await leer(vigente);
        } while (vigente() && pendiente);
      } finally {
        if (vigente()) enCurso = undefined;
      }
    }
    enCurso = ejecutar();
    return enCurso;
  }

  return { activar, cargar };
}
