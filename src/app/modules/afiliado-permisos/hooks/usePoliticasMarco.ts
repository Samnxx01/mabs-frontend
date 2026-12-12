/**
 * Selección de políticas runtime vinculadas a la herenciaCliente de un rol corporativo.
 */
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
  type PoliticaRuntime,
  getPoliticasCatalogo,
  guardarPoliticasMarco,
} from '../api/marco.api';
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

/** Id público normalizado de una política. */
export const idDePolitica = (p: PoliticaRuntime): string => normalizePublicIdForApi(p.iud ?? p._id);

/** Filtra por código, dominio, tipo, efecto o alcance. */
export const filtrarPoliticas = (politicas: PoliticaRuntime[], filtro: string): PoliticaRuntime[] => {
  const filtroNorm = filtro.trim().toLowerCase();
  return politicas.filter((p) => {
    if (!filtroNorm) return true;
    return `${p.codigo} ${p.dominio} ${p.tipo} ${p.efecto} ${p.scope?.tipo ?? ''}`
      .toLowerCase()
      .includes(filtroNorm);
  });
};

interface OpcionesPoliticasMarco {
  open: boolean;
  rolCorporativoId: string | null;
  /** IDs ya vinculados (preselección). */
  politicasRuntimeIds: string[];
  onGuardado?: (ids: string[]) => void;
  onClose: () => void;
}

/**
 * Carga el catálogo, mantiene la selección y la guarda.
 * @param opciones Estado del diálogo, rol y avisos al padre.
 */
export function usePoliticasMarco({
  open,
  rolCorporativoId,
  politicasRuntimeIds,
  onGuardado,
  onClose,
}: OpcionesPoliticasMarco) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [politicas, setPoliticas] = useState<PoliticaRuntime[]>([]);
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [filtro, setFiltro] = useState('');

  // Al abrir (o cambiar la preselección) se reinicia el filtro y se enciende la carga durante el render.
  useAjustarAlCambiar([open, politicasRuntimeIds], () => {
    if (open) {
      setLoading(true);
      setFiltro('');
    }
  }, { incluirMontaje: true });

  // Carga el catálogo al abrir (con promesas, para que los setState ocurran en callbacks); `loading` ya se encendió arriba.
  useEffect(() => {
    if (!open) return;
    getPoliticasCatalogo()
      .then((res) => {
        const lista = (res?.politicas ?? []).filter((p) => p.activo !== false);
        setPoliticas(lista);
        const preIds = new Set(
          politicasRuntimeIds
            .map((id) => normalizePublicIdForApi(id))
            .filter(Boolean),
        );
        setSeleccionados(preIds);
      })
      .catch((err: unknown) => {
        toast.error(err instanceof Error ? err.message : 'Error al cargar catálogo de políticas');
      })
      .finally(() => setLoading(false));
  }, [open, politicasRuntimeIds]);

  const politicasFiltradas = useMemo(() => filtrarPoliticas(politicas, filtro), [politicas, filtro]);

  const togglePolitica = (id: string, checked: boolean) => {
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleGuardar = async () => {
    if (!rolCorporativoId) {
      toast.warn('No hay rol corporativo seleccionado.');
      return;
    }
    setSaving(true);
    try {
      const politicaIds = [...seleccionados];
      const res = await guardarPoliticasMarco({
        rolCorporativoId: normalizePublicIdForApi(rolCorporativoId),
        politicaIds: politicaIds.map((id) => normalizePublicIdForApi(id)),
      });
      toast.success(res?.msg || `${politicaIds.length} política(s) guardadas en herenciaCliente.`);
      onGuardado?.(politicaIds);
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar políticas');
    } finally {
      setSaving(false);
    }
  };

  return {
    loading,
    saving,
    politicas,
    politicasFiltradas,
    seleccionados,
    filtro,
    setFiltro,
    togglePolitica,
    handleGuardar,
  };
}
