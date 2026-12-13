/**
 * Alcance de reglas contables asignables a productos.
 * Services: inventarioService#obtenerConfig y #actualizarConfigProductos; reglasContablesService#listarAmbitosActivos.
 * Al abrir pide configuración y ámbitos en paralelo; guardar es una acción del usuario. Entrega catálogo, selección,
 * `loading` y `saving`. No tiene suscripciones que limpiar. Los errores se muestran en un toast.
 */
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import inventarioService from '@/app/services/inventarioService';
import reglasContablesService, { type AmbitoReglaContable } from '@/app/services/reglasContablesService';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

const mensajeError = (error: unknown): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar el alcance.';

export function useAlcanceReglasProductos({ open, onOpenChange, onSaved }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (ambitos: string[]) => void;
}) {
  const [catalogo, setCatalogo] = useState<AmbitoReglaContable[]>([]);
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  /** Lee configuración y ámbitos; `loading` lo marca el ajuste en render al abrir. */
  const leer = useCallback((): Promise<void> => Promise.all([
    inventarioService.obtenerConfig(),
    reglasContablesService.listarAmbitosActivos(),
  ])
    .then(([config, ambitos]) => {
      setCatalogo(ambitos);
      setSeleccionados(config?.productos?.ambitosReglaContable ?? []);
    })
    .catch((error) => { toast.error(mensajeError(error)); })
    .finally(() => { setLoading(false); }), []);

  useAjustarAlCambiar([open], () => { if (open) setLoading(true); }, { incluirMontaje: true });
  useEffect(() => {
    if (open) void leer();
  }, [leer, open]);

  const marcar = (codigo: string, checked: boolean): void => setSeleccionados((prev) => checked
    ? [...new Set([...prev, codigo])]
    : prev.filter((item) => item !== codigo));

  const guardar = async (): Promise<void> => {
    try {
      setSaving(true);
      await inventarioService.actualizarConfigProductos({ ambitosReglaContable: seleccionados });
      toast.success(seleccionados.length
        ? 'Alcance de reglas de productos actualizado.'
        : 'Alcance dinámico habilitado: se mostrarán todas las reglas activas.');
      onSaved(seleccionados);
      onOpenChange(false);
    } catch (error) {
      toast.error(mensajeError(error));
    } finally {
      setSaving(false);
    }
  };

  return { catalogo, seleccionados, loading, saving, marcar, guardar };
}
