import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTipoListarGlobalesContextoRoles } from '@/app/services/admin/reglasTenantGlobalService';
import {
  esSesionListadoPlataforma,
  filasUnicasTenantGlobal,
  filtrarTenantGlobales,
  pickActor,
  pickRows,
  type ActorContext,
  type TenantGlobalListRow,
} from '@/app/services/admin/reglasTenantGlobalUtil';

/**
 * Listado de tenant globales autorizados por el API, con filtro de texto y recarga.
 * @returns Filas filtradas, actor de la sesión y estados de carga.
 */
export function useTenantGlobalesLista() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rows, setRows] = useState<TenantGlobalListRow[]>([]);
  const [actor, setActor] = useState<ActorContext | null>(null);
  const [query, setQuery] = useState('');

  /** Lee los tenant globales; quien la invoque decide si marca carga y limpia el error antes. */
  const leer = useCallback((): Promise<void> => getTipoListarGlobalesContextoRoles()
    .then((res) => {
      setRows(filasUnicasTenantGlobal(pickRows(res)));
      setActor(pickActor(res));
    })
    .catch((e: unknown) => {
      const msg = e instanceof Error ? e.message : 'No se pudieron cargar los tenant globales';
      setError(msg);
      setRows([]);
      setActor(null);
    })
    .finally(() => { setLoading(false); }), []);

  /** Recarga a petición. */
  const loadTenantGlobales = useCallback((): Promise<void> => {
    setLoading(true);
    setError('');
    return leer();
  }, [leer]);

  useEffect(() => {
    void leer();
  }, [leer]);

  const filtered = useMemo(() => filtrarTenantGlobales(rows, query), [rows, query]);
  const sesionListadoPlataforma = esSesionListadoPlataforma(actor);

  return { loading, error, actor, query, setQuery, filtered, sesionListadoPlataforma, loadTenantGlobales };
}
