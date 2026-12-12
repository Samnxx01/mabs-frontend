/**
 * @module
 * Carga el detalle de una parametrización de membresía para MembresiaDetalleDialog (lógica movida tal cual desde el componente).
 *
 * Capas y carga:
 * - Services: membresiaDetalleDialogService#getApi (GET /api/membresia/seguridad/crear/parametrizacion/membresia/{id}) y
 *   parametrizacionMembresiaApi#normalizeMembresiaPrecioFromApi.
 * - Cuándo llama: cada vez que cambia `id` y no es nulo. Dependencias: [id].
 * - Entrega: `detalle` (fila normalizada o null) y `error` (texto). Cargando = `id` sin `detalle` ni `error`.
 * - Limpieza: marca la respuesta como obsoleta al cambiar de id o desmontar; no aborta la petición.
 * - Caché: NO EXISTE (solo comparte GET idénticos en vuelo dentro de apiFetch). Realtime: NO EXISTE.
 */
import { useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { normalizeMembresiaPrecioFromApi, type MembresiaPrecioRow } from '@/app/services/admin/parametrizacionMembresiaApi';
import { getApi } from '@/app/services/admin/membresiaDetalleDialogService';

export function useMembresiaDetalle(id: string | null) {
  const [detalle, setDetalle] = useState<MembresiaPrecioRow | null>(null);
  const [error, setError] = useState('');
  // Al cambiar de id se descartan detalle y error durante el render (en el montaje ya están vacíos).
  useAjustarAlCambiar([id], () => { setDetalle(null); setError(''); });
  useEffect(() => {
    let vigente = true;
    if (id) void getApi(id).then(response => {
      if (!vigente) return;
      const row = response?.data && normalizeMembresiaPrecioFromApi(response.data);
      if (!row) throw new Error('No se pudo cargar la parametrizacion.');
      setDetalle(row);
    }).catch(error => { if (vigente) setError(error instanceof Error ? error.message : 'No se pudo cargar la parametrizacion.'); });
    return () => { vigente = false; };
  }, [id]);
  return { detalle, error };
}
