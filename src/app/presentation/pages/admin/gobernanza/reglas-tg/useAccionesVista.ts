import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apiFetch } from '@/app/services/api';
import type { ModoReglasTg } from './useReglasTg';

/** Submenú (vista hija) de cada operación; la acción puede estar heredada en la vista del módulo o en la del submenú. */
const SUBVISTA_POR_MODO: Partial<Record<ModoReglasTg, string>> = {
  crear: 'crear-reglas-tg',
  actualizar: 'actualizar-tg',
  desactivar: 'desactivar-tg',
};

/** Método HTTP que necesita cada operación del panel. */
export const METODO_POR_MODO: Record<ModoReglasTg, 'POST' | 'PUT' | 'DELETE'> = {
  crear: 'POST',
  actualizar: 'PUT',
  desactivar: 'DELETE',
  eliminar: 'DELETE',
};

type Estado = { cargando: boolean; metodos: Set<string> | null };

/**
 * Métodos HTTP que el usuario puede ejecutar en la vista actual (misma regla que aplica el backend).
 * `metodos === null` significa que no se pudo consultar: la UI no bloquea y el API sigue siendo la autoridad.
 */
export function useAccionesVista(modo: ModoReglasTg) {
  const { pathname } = useLocation();
  const [estado, setEstado] = useState<Estado>({ cargando: true, metodos: null });

  const paths = useMemo(() => {
    const base = pathname.replace(/\/+$/, '');
    const sub = SUBVISTA_POR_MODO[modo];
    const sinSub = base.replace(/\/(crear-reglas-tg|actualizar-tg|desactivar-tg|listar-reglas-tg)$/, '');
    return [...new Set([sinSub, sub ? `${sinSub}/${sub}` : null].filter(Boolean) as string[])];
  }, [pathname, modo]);

  useEffect(() => {
    let activo = true;
    setEstado({ cargando: true, metodos: null });
    apiFetch(`/api/seguridad/rutas/mis-acciones?paths=${encodeURIComponent(paths.join(','))}`, { method: 'GET' })
      .then((res: any) => {
        if (!activo) return;
        const lista: string[] = Array.isArray(res?.data?.metodos) ? res.data.metodos : [];
        setEstado({ cargando: false, metodos: new Set(lista.map((m) => String(m).toUpperCase())) });
      })
      .catch(() => { if (activo) setEstado({ cargando: false, metodos: null }); });
    return () => { activo = false; };
  }, [paths]);

  const requerido = METODO_POR_MODO[modo];
  const puedeEscribir = estado.metodos ? estado.metodos.has(requerido) : true;
  return {
    cargando: estado.cargando,
    metodos: estado.metodos,
    requerido,
    /** Solo lectura: el usuario no tiene heredado el método que exige esta operación. */
    soloLectura: !estado.cargando && !puedeEscribir,
  };
}
