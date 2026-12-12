// Estado y acciones de los catálogos de libro fiscal del tenant.
import React from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type InventarioLibroFiscalCatalogoHijo } from '@/app/services/inventarioService';
import {
  agregarRegistroLibroFiscal,
  alternarActivoLibroFiscal,
  normalizarRegistroLibroFiscal,
  registroLibroFiscalVacio,
} from '@/app/services/inventario/libroFiscalCatalogo';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

export type CatalogoTenantModo = 'tipos-libro' | 'periodicidades';

/**
 * Catálogo de tipos de libro fiscal o periodicidades del tenant: carga, alta local, activación y guardado.
 * @param p.open Dispara la carga. @param p.modo Catálogo a administrar. @param p.onSaved Aviso tras guardar.
 */
export function useInventarioLibroFiscalCatalogoTenantModal({ open, modo, onSaved }: { open: boolean; modo: CatalogoTenantModo; onSaved?: () => void }) {
  const [rows, setRows] = React.useState<InventarioLibroFiscalCatalogoHijo[]>([]);
  const [draft, setDraft] = React.useState<InventarioLibroFiscalCatalogoHijo>(registroLibroFiscalVacio());
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const cargar = React.useCallback(async () => {
    if (modo === 'tipos-libro') return inventarioService.listarTiposLibroFiscalCatalogo();
    return inventarioService.listarPeriodicidadesLibroFiscalCatalogo();
  }, [modo]);

  const guardarCatalogo = React.useCallback(async (data: InventarioLibroFiscalCatalogoHijo[]) => {
    if (modo === 'tipos-libro') return inventarioService.guardarTiposLibroFiscalCatalogo(data);
    return inventarioService.guardarPeriodicidadesLibroFiscalCatalogo(data);
  }, [modo]);

  // Al abrir (o cambiar de catálogo): reinicio durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, cargar], () => {
    if (open) { setLoading(true); setDraft(registroLibroFiscalVacio()); }
  }, { incluirMontaje: true });
  React.useEffect(() => {
    if (!open) return;
    let mounted = true;
    cargar()
      .then((data) => {
        if (mounted) setRows(data);
      })
      .catch((err) => {
        if (mounted) {
          setRows([]);
          toast.error(err instanceof Error ? err.message : 'No se pudo cargar el catalogo.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [open, cargar]);

  const agregar = (): void => {
    const next = normalizarRegistroLibroFiscal(draft);
    if (!next.codigo || !next.nombre) {
      toast.error('Codigo y nombre son obligatorios.');
      return;
    }
    setRows((prev) => agregarRegistroLibroFiscal(prev, next));
    setDraft(registroLibroFiscalVacio());
  };

  const guardar = async (): Promise<void> => {
    if (!rows.some((row) => row.activo)) {
      toast.error('Debe existir al menos un registro activo.');
      return;
    }
    setSaving(true);
    try {
      const saved = await guardarCatalogo(rows);
      setRows(saved);
      toast.success('Catalogo guardado.');
      onSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar el catalogo.');
    } finally {
      setSaving(false);
    }
  };

  /** Activa o desactiva localmente un registro; se persiste al guardar. */
  const alternarActivo = (codigo: string): void => {
    setRows((prev) => alternarActivoLibroFiscal(prev, codigo));
  };

  return {
    rows,
    draft,
    setDraft,
    loading,
    saving,
    agregar,
    guardar,
    alternarActivo,
  };
}
