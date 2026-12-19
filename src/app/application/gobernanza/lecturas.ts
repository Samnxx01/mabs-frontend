/** Cada canal representa un recurso visual. Invalidar una lectura nunca cancela una escritura. */
export function crearControlLecturas() {
  let version = 0;
  const actual = () => {
    const solicitud = version;
    return () => solicitud === version;
  };
  const invalidar = () => { version += 1; };
  return { actual, invalidar, iniciar() { invalidar(); return actual(); } };
}

/** Conserva el orden del selector y deja de iniciar consultas al cambiar de rama. */
export async function consultarRamas<T>(
  ids: string[], consultar: (id: string) => Promise<T>, vigente: () => boolean,
): Promise<T[]> {
  const resultados: T[] = [];
  let siguiente = 0;
  let fallo = false;
  async function trabajador() {
    while (!fallo && vigente() && siguiente < ids.length) {
      const indice = siguiente++;
      try {
        resultados[indice] = await consultar(ids[indice]);
      } catch (error) {
        fallo = true;
        throw error;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, ids.length) }, trabajador));
  return vigente() ? resultados : [];
}
