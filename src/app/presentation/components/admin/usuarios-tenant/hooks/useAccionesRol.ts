import { useEffect, useRef, useState } from 'react';
import {
  guardarAccionesRol,
  obtenerAccionesRol,
  type AccionRolCatalogo as Accion,
  type TipoRolAcciones as TipoRol,
} from '@/app/services/rolesTenantService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones del editor de acciones de un rol.
 * @param tipo Colección a la que pertenece el rol.
 * @param rolId Rol que se edita.
 * @returns Diálogo, catálogo, selección editable y acción de guardado.
 */
export function useAccionesRol(tipo: TipoRol, rolId: string) {
  const [open, setOpen] = useState(false);
  const [catalogo, setCatalogo] = useState<Accion[]>([]);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Marca de cambios sin guardar: la recarga en vivo no pisa la selección.
  const editadoRef = useRef(false);
  // Rol visible, para descartar respuestas en vivo de otro rol.
  const rolRef = useRef('');
  useEffect(() => { rolRef.current = `${tipo}|${rolId}`; }); // refleja la última versión sin escribir el ref durante el render

  // Al abrir (o cambiar de rol) se enciende la carga y se limpia el error durante el render (no en el efecto).
  useAjustarAlCambiar([open, tipo, rolId], () => {
    if (open) { setLoading(true); setError(''); }
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open) return;
    let vigente = true;
    editadoRef.current = false;
    obtenerAccionesRol(tipo, rolId).then((res) => {
      if (!vigente) return;
      setCatalogo(res.catalogo); setSeleccion(res.acciones);
    }).catch((err: Error) => {
      if (!vigente) return;
      // Sin lectura no se deja la selección anterior (podía tener marcas descartadas) lista para guardar.
      setCatalogo([]); setSeleccion([]); setError(err.message);
    })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, tipo, rolId]);

  // Las acciones del rol cambiaron en otra sesión: se actualiza el catálogo y, sin cambios propios, la selección.
  useEventoRealtime('accionesRol', () => {
    if (!open) return;
    const pedido = rolRef.current;
    obtenerAccionesRol(tipo, rolId)
      .then((res) => {
        if (pedido !== rolRef.current) return;
        setCatalogo(res.catalogo);
        if (!editadoRef.current) setSeleccion(res.acciones);
      })
      .catch(() => { /* se conserva lo visible */ });
  });

  /** Marca o desmarca una acción. */
  const marcar = (id: string, marcada: boolean): void => {
    editadoRef.current = true;
    setSeleccion(prev => (marcada ? [...prev, id] : prev.filter(value => value !== id)));
  };

  async function guardar() {
    setLoading(true); setError('');
    try {
      await guardarAccionesRol(tipo, rolId, seleccion);
      setOpen(false);
      window.dispatchEvent(new Event('mabs:permisos-actualizados'));
    } catch (err) { setError(err instanceof Error ? err.message : 'No se pudieron guardar las acciones.'); }
    finally { setLoading(false); }
  }

  return { open, setOpen, catalogo, seleccion, loading, error, marcar, guardar };
}
