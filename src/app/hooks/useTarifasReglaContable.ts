import { useCallback, useEffect, useState } from 'react';
import reglasContablesService, { type TarifaReglaContable } from '@/app/services/reglasContablesService';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

export function useTarifasReglaContable({
  admin = false,
  tipoReglaCodigo,
  refreshKey = 0,
  enabled = true,
}: {
  admin?: boolean;
  tipoReglaCodigo?: string;
  refreshKey?: number;
  enabled?: boolean;
} = {}) {
  const [tarifas, setTarifas] = useState<TarifaReglaContable[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Lee sin marcar la carga ni limpiar el error: eso lo hacen `recargar` o el ajuste en render. */
  const leer = useCallback((): Promise<TarifaReglaContable[]> => {
    if (!enabled) return Promise.resolve([]);
    const consulta = admin
      ? reglasContablesService.listarTarifasAdmin()
      : reglasContablesService.listarTarifasActivas(tipoReglaCodigo);
    return consulta
      .then((data) => {
        setTarifas(data);
        return data;
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'Error cargando tarifas';
        setError(msg);
        setTarifas([]);
        return [] as TarifaReglaContable[];
      })
      .finally(() => { setLoading(false); });
  }, [admin, tipoReglaCodigo, enabled]);

  /** Recarga a petición: marca la carga, limpia el error y vuelve a leer. */
  const recargar = useCallback(async (): Promise<TarifaReglaContable[]> => {
    if (!enabled) return [];
    setLoading(true);
    setError(null);
    return leer();
  }, [enabled, leer]);

  // Al montar o al cambiar las entradas se marca la carga durante el render; el efecto solo lee.
  useAjustarAlCambiar([admin, tipoReglaCodigo, enabled, refreshKey], () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
  }, { incluirMontaje: true });
  useEffect(() => {
    void leer();
  }, [leer, refreshKey]);

  return { tarifas, loading, error, recargar };
}
