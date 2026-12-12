import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
  getJerarquiaUsuarios,
  getTenantsGlobalRegistro,
  getTenantsSuperAdmin,
} from '@/app/services/tenantUsuariosService';
import { getApi, putApi } from '@/app/services/admin/alcanceTenantsMultinivelDialogService';
import {
  agruparTenants,
  alcancePorDefecto,
  cambiarAlcanceDeFila,
  cambiarAlcanceDeSaYSusTg,
  filasConCambios,
  rutaAlcance,
  unirFuentesDeTenants,
  type AlcanceMultinivel,
  type FilaTenant,
} from '@/app/services/admin/alcanceTenantsMultinivelUtil';

interface Opciones {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Se llama tras guardar para que la pantalla recargue el alcance del tenant activo. */
  onSaved?: () => void;
}

/**
 * Carga los tenants al alcance del usuario, permite proponer alcances y guardarlos.
 * @returns Estado del diálogo y sus acciones.
 */
export function useAlcanceTenantsMultinivel({ open, onOpenChange, onSaved }: Opciones) {
  const [filas, setFilas] = useState<FilaTenant[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const [jerarquia, sas, tgsRegistro] = await Promise.all([
        getJerarquiaUsuarios({ forceRefresh: true }).catch(() => null),
        getTenantsSuperAdmin(true).catch(() => ({ tenants: [] })),
        getTenantsGlobalRegistro(true).catch(() => ({ tenantsGlobales: [] })),
      ]);

      const lista = unirFuentesDeTenants(jerarquia, sas, tgsRegistro);
      // Alcance vigente de cada tenant (una consulta por tenant).
      await Promise.all(lista.map(async (fila) => {
        try {
          const r = await getApi(rutaAlcance, fila);
          const valor = (r?.parametrizacion?.alcanceMultinivel as AlcanceMultinivel | undefined)
            ?? alcancePorDefecto(fila.tipo);
          fila.actual = valor;
          fila.nuevo = valor;
        } catch {
          fila.sinLectura = true;
        }
      }));
      setFilas(lista);
    } catch (err) {
      toast.error((err as { message?: string } | null)?.message || 'No se pudieron cargar los tenants.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) { setBusqueda(''); void cargar(); }
  }, [open, cargar]);

  /** El selector de un SA arrastra a sus TG; el de un TG solo cambia su fila. */
  const cambiarAlcance = (fila: FilaTenant, valor: AlcanceMultinivel): void =>
    setFilas((prev) => (fila.tipo === 'SA'
      ? cambiarAlcanceDeSaYSusTg(prev, fila.id, valor)
      : cambiarAlcanceDeFila(prev, fila.tipo, fila.id, valor)));

  const grupos = useMemo(() => agruparTenants(filas, busqueda), [filas, busqueda]);
  const cambios = useMemo(() => filasConCambios(filas), [filas]);

  const guardar = async (): Promise<void> => {
    setSaving(true);
    const resultados = await Promise.allSettled(cambios.map((f) => putApi(rutaAlcance, f)));
    const fallidos = resultados.filter((r) => r.status === 'rejected').length;
    if (fallidos) toast.error(`${fallidos} de ${cambios.length} cambios no se pudieron guardar.`);
    else toast.success('Alcance actualizado.');
    setSaving(false);
    await cargar();
    onSaved?.();
    if (!fallidos) onOpenChange(false);
  };

  return { loading, saving, busqueda, setBusqueda, grupos, cambios, cambiarAlcance, guardar };
}
