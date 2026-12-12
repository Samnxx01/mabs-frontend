import { useAlcanceFormulario } from '@/app/hooks/useAlcanceFormulario';
import { useNivelesReferidoRealtime } from '@/app/realtime/useNivelesReferidoRealtime';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
  getJerarquiaUsuarios,
  getTenantsGlobalRegistro,
  getTenantsSuperAdmin,
} from '@/app/services/tenantUsuariosService';
import { getApi, putApi } from '@/app/services/admin/alcanceTenantsMultinivelDialogService';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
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
  const capacidad = useAlcanceFormulario(open);
  const [filas, setFilas] = useState<FilaTenant[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  /** Lee los tenants al alcance; quien la invoque decide si marca `loading` antes. */
  const leer = useCallback(async () => {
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

  /** Recarga marcando `loading` (uso desde acciones del usuario). */
  const cargar = useCallback(async () => {
    setLoading(true);
    await leer();
  }, [leer]);

  // Al abrir: limpia la búsqueda y marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open], () => { if (open) { setBusqueda(''); setLoading(true); } }, { incluirMontaje: true });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
    if (open) void leer();
  }, [open, leer]);

  /** El selector de un SA arrastra a sus TG; el de un TG solo cambia su fila. */
  const cambiarAlcance = (fila: FilaTenant, valor: AlcanceMultinivel): void =>
    setFilas((prev) => (fila.tipo === 'SA'
      ? cambiarAlcanceDeSaYSusTg(prev, fila.id, valor)
      : cambiarAlcanceDeFila(prev, fila.tipo, fila.id, valor)));

  const grupos = useMemo(() => agruparTenants(filas, busqueda), [filas, busqueda]);
  const cambios = useMemo(() => filasConCambios(filas), [filas]);

  useNivelesReferidoRealtime(() => { if (open && !saving && !cambios.length) return leer(); }, ['alcance']);

  const guardar = async (): Promise<void> => {
    if (saving || capacidad.loading || !capacidad.puedeParametrizar || capacidad.error) return;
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

  return { loading: loading || capacidad.loading, puedeParametrizar: capacidad.puedeParametrizar && !capacidad.error, saving, busqueda, setBusqueda, grupos, cambios, cambiarAlcance, guardar };
}
