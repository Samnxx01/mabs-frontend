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

  const cargar = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      const [config, ambitos] = await Promise.all([
        inventarioService.obtenerConfig(),
        reglasContablesService.listarAmbitosActivos(),
      ]);
      setCatalogo(ambitos);
      setSeleccionados(config?.productos?.ambitosReglaContable ?? []);
    } catch (error) {
      toast.error(mensajeError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- cargar marca loading y toasts de error al iniciar y solo debe correr al abrir el diálogo; no se puede ajustar en render sin cambiar el momento de la petición.
    if (open) void cargar();
  }, [cargar, open]);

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
