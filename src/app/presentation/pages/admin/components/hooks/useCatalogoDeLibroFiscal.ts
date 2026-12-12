// Estado y acciones comunes de los catálogos propios de un libro fiscal (formatos y periodicidades).
import React from 'react';
import { toast } from 'react-toastify';
import type { InventarioLibroFiscalCatalogoHijo, InventarioLibroFiscalConfig } from '@/app/services/inventarioService';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import {
  agregarRegistroLibroFiscal,
  alternarActivoLibroFiscal,
  normalizarRegistroLibroFiscal,
  registroLibroFiscalVacio,
} from '@/app/services/inventario/libroFiscalCatalogo';

/** Origen de datos y textos del catálogo: permite reutilizar el hook sin cambiarlo (abierto/cerrado). */
export type FuenteCatalogoLibroFiscal = {
  listar: (libroId: string) => Promise<InventarioLibroFiscalCatalogoHijo[]>;
  guardar: (libroId: string, rows: InventarioLibroFiscalCatalogoHijo[]) => Promise<InventarioLibroFiscalCatalogoHijo[]>;
  errorCarga: string;
  exitoGuardado: string;
  errorGuardado: string;
};

/**
 * @param open Dispara la carga al abrir el diálogo.
 * @param libro Libro fiscal dueño del catálogo.
 * @param fuente Debe ser estable (declarada fuera del componente) para no repetir la carga.
 */
export function useCatalogoDeLibroFiscal(open: boolean, libro: InventarioLibroFiscalConfig | null, fuente: FuenteCatalogoLibroFiscal) {
  const [rows, setRows] = React.useState<InventarioLibroFiscalCatalogoHijo[]>([]);
  const [draft, setDraft] = React.useState<InventarioLibroFiscalCatalogoHijo>(registroLibroFiscalVacio());
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  // Al abrir o cambiar de libro: reinicio durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, libro?.iud, fuente], () => {
    if (open && libro?.iud) { setLoading(true); setDraft(registroLibroFiscalVacio()); }
  }, { incluirMontaje: true });
  React.useEffect(() => {
    if (!open || !libro?.iud) return;
    let mounted = true;
    fuente
      .listar(libro.iud)
      .then((data) => {
        if (mounted) setRows(data);
      })
      .catch((err) => {
        if (mounted) {
          setRows([]);
          toast.error(err instanceof Error ? err.message : fuente.errorCarga);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [open, libro?.iud, fuente]);

  /** Añade o actualiza localmente el registro del formulario. */
  const agregar = (): void => {
    const next = normalizarRegistroLibroFiscal(draft);
    if (!next.codigo || !next.nombre) {
      toast.error('Codigo y nombre son obligatorios.');
      return;
    }
    setRows((prev) => agregarRegistroLibroFiscal(prev, next));
    setDraft(registroLibroFiscalVacio());
  };

  /** Activa o desactiva localmente un registro; se persiste al guardar. */
  const alternarActivo = (codigo: string): void => {
    setRows((prev) => alternarActivoLibroFiscal(prev, codigo));
  };

  const guardar = async (): Promise<void> => {
    if (!libro?.iud) return;
    setSaving(true);
    try {
      const saved = await fuente.guardar(libro.iud, rows);
      setRows(saved);
      toast.success(fuente.exitoGuardado);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : fuente.errorGuardado);
    } finally {
      setSaving(false);
    }
  };

  return { rows, draft, setDraft, loading, saving, agregar, alternarActivo, guardar };
}
