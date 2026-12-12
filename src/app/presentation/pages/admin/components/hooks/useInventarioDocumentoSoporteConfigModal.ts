// Estado y acciones de la parametrización de documentos soporte.
import type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';
import { useEffect, useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { clampSequenceDigits, formatDocNumero } from '@/app/services/inventario/documentoSoporteNumeracion';
import { toast } from 'react-toastify';
import inventarioService from '@/app/services/inventarioService';

const newId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export const defaultDocumentoSoporteTipos = (): DocumentoSoporteTipoConfig[] => [
  {
    id: newId(),
    codigo: 'RECEPCION_OC',
    prefijo: 'REC',
    padding: 6,
    siguiente: 1,
    activo: true,
  },
];

type Draft = Omit<DocumentoSoporteTipoConfig, 'id'> & { id?: string };

const blankDraft = (): Draft => ({
  codigo: '',
  prefijo: '',
  padding: 6,
  siguiente: 1,
  activo: true,
});

/**
 * Edición de los tipos de documento soporte: carga, alta/actualización local, reinicio de secuencia y guardado.
 * @param p.open Dispara la carga. @param p.onSaved Recibe los tipos persistidos. @param p.onOpenChange Cierra tras guardar.
 */
export function useInventarioDocumentoSoporteConfigModal({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; onSaved?: (tipos: DocumentoSoporteTipoConfig[]) => void }) {
  const [rows, setRows] = useState<DocumentoSoporteTipoConfig[]>([]);
  const [draft, setDraft] = useState<Draft>(blankDraft());
  const [savingConfig, setSavingConfig] = useState(false);
  const [syncingCodigo, setSyncingCodigo] = useState<string | null>(null);

  // Al abrir: reinicia filas y borrador durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open], () => { if (open) { setRows([]); setDraft(blankDraft()); } }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    inventarioService.listarDocumentosSoporte()
      .then((serverRows) => {
        if (cancelled) return;
        setRows(serverRows);
      })
      .catch((error) => {
        console.error('Error cargando documentos soporte:', error);
        toast.error('No se pudo cargar la parametrizacion del servidor.');
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const activeCount = useMemo(() => rows.filter((r) => r.activo).length, [rows]);

  const addOrUpdate = (): void => {
    const codigo = draft.codigo.trim().toUpperCase();
    const prefijo = draft.prefijo.trim().toUpperCase();
    const padding = clampSequenceDigits(draft.padding);
    const siguiente = Math.max(1, Number(draft.siguiente) || 1);
    if (!codigo) {
      toast.error('El código del tipo es obligatorio.');
      return;
    }
    if (!prefijo) {
      toast.error('El prefijo es obligatorio.');
      return;
    }
    const nextRow: DocumentoSoporteTipoConfig = {
      id: draft.id || newId(),
      codigo,
      prefijo,
      padding,
      siguiente,
      activo: draft.activo !== false,
    };
    setRows((prev) => {
      const exists = prev.some((r) => r.id === nextRow.id || r.codigo === nextRow.codigo);
      const merged = exists
        ? prev.map((r) => (r.id === nextRow.id || r.codigo === nextRow.codigo ? { ...r, ...nextRow, id: r.id } : r))
        : [...prev, nextRow];
      return merged.sort((a, b) => a.codigo.localeCompare(b.codigo));
    });
    setDraft(blankDraft());
  };

  const remove = (id: string): void => {
    setRows((prev) => prev.filter((r) => r.id !== id));
    if (draft.id === id) setDraft(blankDraft());
  };

  const toggleActive = (id: string): void => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, activo: !r.activo } : r)));
  };

  const reiniciarSecuencia = async (row: DocumentoSoporteTipoConfig): Promise<void> => {
    const codigoNorm = row.codigo.trim().toUpperCase();
    if (!codigoNorm) return;
    if (row.puedeReiniciarSecuencia === false || (row.totalRecepciones ?? 0) > 0) {
      toast.error(
        `No se puede reiniciar: hay ${row.totalRecepciones ?? 1} recepcion(es) en inventarioRecepcionCompra para ${codigoNorm}.`,
      );
      return;
    }
    try {
      setSyncingCodigo(codigoNorm);
      const result = await inventarioService.sincronizarSecuenciaDocumentoSoporte(codigoNorm);
      const serverRows = await inventarioService.listarDocumentosSoporte();
      setRows(serverRows);
      onSaved?.(serverRows);
      if (draft.codigo === codigoNorm) {
        setDraft((p) => ({ ...p, siguiente: result.siguiente }));
      }
      toast.success(`Secuencia reiniciada para ${codigoNorm}. Siguiente consecutivo: ${result.siguienteFormateado}.`);
    } catch (error) {
      console.error('Error sincronizando secuencia documento soporte:', error);
      toast.error(
        error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo reiniciar la secuencia.',
      );
    } finally {
      setSyncingCodigo(null);
    }
  };

  const save = async (): Promise<void> => {
    if (rows.length === 0) {
      toast.error('Debes tener al menos un tipo.');
      return;
    }
    if (rows.every((r) => !r.activo)) {
      toast.error('Debe existir al menos un tipo activo.');
      return;
    }
    try {
      setSavingConfig(true);
      const savedRows = await inventarioService.guardarDocumentosSoporte(rows);
      onSaved?.(savedRows);
      toast.success('Tipos de documento soporte guardados.');
      onOpenChange(false);
    } catch (error) {
      console.error('Error guardando documentos soporte:', error);
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar la parametrizacion.');
    } finally {
      setSavingConfig(false);
    }
  };

  const previewNumero = formatDocNumero(
    {
      prefijo: draft.prefijo.trim().toUpperCase() || 'DOC',
      padding: draft.padding,
    },
    draft.siguiente
  );

  return {
    rows,
    draft,
    setDraft,
    savingConfig,
    syncingCodigo,
    activeCount,
    addOrUpdate,
    remove,
    toggleActive,
    reiniciarSecuencia,
    save,
    previewNumero,
  };
}
