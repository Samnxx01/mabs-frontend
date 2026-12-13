import { useCallback, useEffect, useState } from 'react';
import reglasContablesService, { type AmbitoReglaContable } from '@/app/services/reglasContablesService';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

export type UseAmbitosReglaContableOptions = {
  admin?: boolean;
  refreshKey?: number;
  enabled?: boolean;
};

export function useAmbitosReglaContable({
  admin = false,
  refreshKey = 0,
  enabled = true,
}: UseAmbitosReglaContableOptions = {}) {
  const [ambitos, setAmbitos] = useState<AmbitoReglaContable[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Lee sin marcar la carga ni limpiar el error: eso lo hacen `recargar` o el ajuste en render. */
  const leer = useCallback((): Promise<AmbitoReglaContable[]> => {
    if (!enabled) return Promise.resolve([]);
    const consulta = admin
      ? reglasContablesService.listarAmbitosAdmin()
      : reglasContablesService.listarAmbitosActivos();
    return consulta
      .then((data) => {
        setAmbitos(data);
        return data;
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'Error cargando ámbitos';
        setError(msg);
        setAmbitos([]);
        return [] as AmbitoReglaContable[];
      })
      .finally(() => { setLoading(false); });
  }, [admin, enabled]);

  /** Recarga a petición: marca la carga, limpia el error y vuelve a leer. */
  const recargar = useCallback(async (): Promise<AmbitoReglaContable[]> => {
    if (!enabled) return [];
    setLoading(true);
    setError(null);
    return leer();
  }, [enabled, leer]);

  // Al montar o al cambiar las entradas se marca la carga durante el render; el efecto solo lee.
  useAjustarAlCambiar([admin, enabled, refreshKey], () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
  }, { incluirMontaje: true });
  useEffect(() => {
    void leer();
  }, [leer, refreshKey]);

  const labelPorCodigo = useCallback(
    (codigo: string) => ambitos.find((a) => a.codigo === codigo)?.nombre ?? codigo,
    [ambitos]
  );

  const resolverPorCodigo = useCallback(
    (codigo: string) => ambitos.find((a) => a.codigo === codigo),
    [ambitos]
  );

  return { ambitos, loading, error, recargar, labelPorCodigo, resolverPorCodigo };
}
