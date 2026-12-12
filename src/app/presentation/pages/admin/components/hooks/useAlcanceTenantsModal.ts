// Estado y acciones comunes de los diálogos "Dar alcance SA / TG": cargar tenants, marcar y guardar.
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useAlcanceFormulario } from '@/app/hooks/useAlcanceFormulario';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

export type TenantAlcance = { tenantId: string; label: string; esActual: boolean };

/** Origen de datos del alcance: cada diálogo aporta el suyo sin modificar el hook (abierto/cerrado). */
export type FuenteAlcanceTenants = {
  cargar: () => Promise<{ tenants: TenantAlcance[]; tenantIds?: string[] }>;
  guardar: (tenantIds: string[]) => Promise<unknown>;
  claveRealtime: string;
  mensajeGuardado: string;
};

type Params = { open: boolean; onClose: () => void; onSaved: () => void };

/**
 * @param params Control del diálogo: apertura, cierre y aviso tras guardar.
 * @param fuente Debe ser estable (declarada fuera del componente) para no repetir la carga.
 * @returns Tenants, selección, banderas de carga/envío y las acciones marcar y guardar.
 */
export function useAlcanceTenantsModal({ open, onClose, onSaved }: Params, fuente: FuenteAlcanceTenants) {
  const capacidad = useAlcanceFormulario(open);
  const [revision, setRevision] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [tenants, setTenants] = useState<TenantAlcance[]>([]);
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);
  const [saving, setSaving] = useState(false);

  // Reinicio al (re)cargar: se aplica durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, revision, fuente, capacidad.loading, capacidad.puedeParametrizar], () => {
    if (!open || capacidad.loading || !capacidad.puedeParametrizar) return;
    setDirty(false);
    setSeleccionados([]);
    setTenants([]);
    setErrorCarga(false);
    setLoading(true);
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open || capacidad.loading || !capacidad.puedeParametrizar) return;
    let vigente = true;
    fuente.cargar().then((config) => {
      if (vigente) { setTenants(config.tenants); setSeleccionados([...new Set([...(config.tenantIds || []), ...config.tenants.filter(tenant => tenant.esActual).map(tenant => tenant.tenantId)])]); }
    }).catch((error) => {
      if (vigente) { setErrorCarga(true); toast.error(error.message || 'No se pudieron cargar los tenants.'); }
    }).finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, revision, fuente, capacidad.loading, capacidad.puedeParametrizar]);

  // Recarga silenciosa si cambia en otra sesión; con cambios sin guardar solo avisa.
  useParametrizacionRealtime([fuente.claveRealtime], () => setRevision((v) => v + 1), open && !saving, dirty);

  /** Marca o desmarca un tenant en la selección. */
  const marcar = (tenantId: string, marcado: boolean) => {
    setDirty(true);
    capacidad.marcarSucio(true);
    setSeleccionados((prev) => marcado ? [...new Set([...prev, tenantId])] : prev.filter((id) => id !== tenantId));
  };

  const guardar = async () => {
    if (!open || loading || errorCarga || saving || capacidad.loading || !capacidad.puedeParametrizar) return;
    setSaving(true);
    try {
      await fuente.guardar(seleccionados);
      toast.success(fuente.mensajeGuardado);
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el alcance.');
    } finally { setSaving(false); }
  };

  return { tenants, seleccionados, loading: loading || capacidad.loading,
    errorCarga: errorCarga || Boolean(capacidad.error), saving, marcar, guardar,
    puedeParametrizar: capacidad.puedeParametrizar };
}
