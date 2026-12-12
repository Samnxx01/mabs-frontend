// Estado y acciones del catálogo de tiempos de seguridad.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { seguridadAlertasService, type TiempoSeguridad } from '@/app/services/seguridadAlertasService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Edición del catálogo de tiempos de seguridad: carga, alta local, recarga en vivo y guardado.
 * @param p.open Dispara la carga. @param p.onSaved Recibe los tiempos guardados. @param p.onOpenChange Cierra tras guardar.
 */
export function useCatalogoTiemposSeguridad({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (v: boolean) => void; onSaved: (items: TiempoSeguridad[]) => void }) {
  const [items, setItems] = useState<TiempoSeguridad[]>([]), [cantidad, setCantidad] = useState('');
  const [unidad, setUnidad] = useState<'MINUTOS' | 'HORAS' | ''>('');
  const [editando, setEditando] = useState<number | null>(null), [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(false), [saving, setSaving] = useState(false), [error, setError] = useState('');
  /** Lee el catálogo; quien la invoque decide si marca `loading` antes. */
  const leer = useCallback(async () => {
    try { const cfg = await seguridadAlertasService.obtener(); setItems(cfg.catalogoTiempos || []); setDirty(false); setCantidad(''); setUnidad(''); setEditando(null); }
    catch (e) { const msg = e instanceof Error ? e.message : 'No se pudo cargar el catálogo.'; setError(msg); toast.error(msg); }
    finally { setLoading(false); }
  }, []);
  /** Recarga marcando `loading` (tiempo real). */
  const cargar = useCallback(async () => { setLoading(true); setError(''); await leer(); }, [leer]);
  // Al abrir: marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, leer], () => { if (open) { setLoading(true); setError(''); } }, { incluirMontaje: true });
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
  useEffect(() => { if (open) void leer(); }, [open, leer]);
  useParametrizacionRealtime(['seguridad'], cargar, open && !saving, dirty);
  const agregar = () => {
    const valor = Number(cantidad), minutos = valor * (unidad === 'HORAS' ? 60 : 1);
    if (!cantidad.trim() || !unidad || !Number.isSafeInteger(valor) || valor < 1 || minutos > 10080) { toast.error('Indica una cantidad entera positiva y minutos u horas, hasta 10.080 minutos.'); return; }
    if (items.some((t) => t.minutos === minutos && t.minutos !== editando)) { toast.error('Ya existe un tiempo equivalente.'); return; }
    if (items.length >= 200 && editando == null) { toast.error('El catálogo admite hasta 200 tiempos.'); return; }
    setItems((prev) => [...prev.filter((t) => t.minutos !== editando), { cantidad: valor, unidad, minutos }].sort((a, b) => a.minutos - b.minutos));
    setCantidad(''); setUnidad(''); setEditando(null); setDirty(true);
  };
  const guardar = async () => {
    if (cantidad || unidad) { toast.info('Agrega o cancela primero el tiempo que estás editando.'); return; }
    setSaving(true);
    try { const rows = await seguridadAlertasService.guardarTiempos(items); onSaved(rows); toast.success('Catálogo de tiempos guardado.'); onOpenChange(false); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };
  /** Solo admite dígitos. */
  const cambiarCantidad = (valor: string) => { if (/^\d*$/.test(valor)) { setCantidad(valor); setDirty(true); } };
  const cambiarUnidad = (valor: string) => { setUnidad(valor as 'MINUTOS' | 'HORAS'); setDirty(true); };
  const limpiar = () => { setCantidad(''); setUnidad(''); setEditando(null); };
  const editar = (t: TiempoSeguridad) => { setDirty(true); setEditando(t.minutos); setCantidad(String(t.cantidad)); setUnidad(t.unidad); };
  const quitar = (t: TiempoSeguridad) => {
    setItems((prev) => prev.filter((r) => r.minutos !== t.minutos));
    setDirty(true);
    if (editando === t.minutos) limpiar();
  };

  return {
    items,
    cantidad,
    unidad,
    editando,
    loading,
    saving,
    error,
    cargar,
    agregar,
    guardar,
    cambiarCantidad,
    cambiarUnidad,
    limpiar,
    editar,
    quitar,
  };
}
