import { useCallback, useEffect, useMemo, useState } from 'react';
import { obtenerCatalogoTenant } from '@/app/services/admin/catalogoTenantService';
import type { CatalogoTenant, TonoPaleta } from '../parametrizacionCatologTenantDatos';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

const VACIO: CatalogoTenant = { secciones: [], endpoints: [], metodos: [], puedeGestionar: false };

/** Carga el catálogo desde el backend y expone las vistas activas que pinta la pantalla. */
export function useCatalogoTenant() {
  const [catalogo, setCatalogo] = useState<CatalogoTenant>(VACIO);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const recargar = useCallback(async () => {
    try {
      setCatalogo(await obtenerCatalogoTenant());
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo.');
    } finally {
      setCargando(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
  useEffect(() => { void recargar(); }, [recargar]);

  // El catálogo se editó en otra sesión: se actualiza en silencio; si falla se conserva lo visible.
  useEventoRealtime('catalogoTenant', () => {
    obtenerCatalogoTenant()
      .then((nuevo) => { setCatalogo(nuevo); setError(''); })
      .catch(() => { /* se conserva el catálogo visible */ });
  });

  const vista = useMemo(() => {
    const secciones = catalogo.secciones.filter((s) => s.estado !== false);
    const activas = new Set(secciones.map((s) => s.id));
    const endpoints = secciones.flatMap((s) =>
      catalogo.endpoints.filter((e) => e.section === s.id && e.estado !== false && activas.has(e.section)));
    const tonosMetodo: Record<string, TonoPaleta> = Object.fromEntries(
      catalogo.metodos.filter((m) => m.estado !== false).map((m) => [m.codigo, m.tono]),
    );
    return { secciones, endpoints, tonosMetodo };
  }, [catalogo]);

  return { catalogo, ...vista, catalogoCargando: cargando, catalogoError: error, recargarCatalogo: recargar };
}
