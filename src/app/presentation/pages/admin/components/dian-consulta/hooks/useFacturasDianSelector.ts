import { useEffect, useState } from 'react';
import { buscarFacturasDian, type FacturaDianOpcion } from '@/app/services/dianService';
/** Consulta con debounce y cancelacion para impedir que una respuesta vieja reemplace la busqueda actual. */
export function useFacturasDianSelector(activo: boolean) {
  const [busqueda, setBusqueda] = useState('');
  const [facturas, setFacturas] = useState<FacturaDianOpcion[]>([]);
  const [seleccionada, setSeleccionada] = useState<FacturaDianOpcion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!activo) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setCargando(true);
      setError('');
      buscarFacturasDian(busqueda, controller.signal).then((res) => {
        if (!controller.signal.aborted) setFacturas(res.data);
      }).catch((err: unknown) => {
        if (!controller.signal.aborted) setError((err as Error).message || 'Error cargando facturas');
      }).finally(() => { if (!controller.signal.aborted) setCargando(false); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [activo, busqueda]);
  const opciones = seleccionada && !facturas.some((f) => f.iud === seleccionada.iud) ? [seleccionada, ...facturas] : facturas;
  return { opciones, setBusqueda, cargando, error, seleccionar: (id: string) => setSeleccionada(opciones.find((f) => f.iud === id) || null) };
}
