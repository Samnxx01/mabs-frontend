/**
 * Consulta del marco activo de cada rol corporativo y resolución de sus vistas y acciones.
 */
import { useCallback, useMemo, useState } from 'react';
import type { AccionOption, Route } from '@/app/services/routesService';
import { getMarcoAfiliadoActivo } from '../api/marco.api';
import type { MarcoPermisosAfiliado, RolMarcoParametrizable } from '../types/marco.types';
import { toId } from '../utils/toId';

/** Marco de un rol, o el error al consultarlo. */
export type MarcoPorRol = { marco: MarcoPermisosAfiliado | null; error?: string };

/**
 * Consulta los marcos al abrir el diálogo.
 * @param roles Roles corporativos parametrizables.
 * @param rutas Catálogo de vistas para traducir ids.
 * @param acciones Catálogo de acciones para traducir ids.
 */
export function useMarcosPorRol(roles: RolMarcoParametrizable[], rutas: Route[], acciones: AccionOption[]) {
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [marcos, setMarcos] = useState<Record<string, MarcoPorRol>>({});

  const rutaPorId = useMemo(() => new Map(rutas.map((r) => [toId(r), r])), [rutas]);
  const accionPorId = useMemo(() => new Map(acciones.map((a) => [toId(a), a])), [acciones]);

  const cargar = useCallback(async () => {
    setCargando(true);
    const resultados = await Promise.all(
      roles.map(async (rol): Promise<[string, MarcoPorRol]> => {
        try {
          const res = await getMarcoAfiliadoActivo(rol._id, false);
          return [rol._id, { marco: res?.marco ?? null }];
        } catch (err: unknown) {
          return [rol._id, { marco: null, error: err instanceof Error ? err.message : 'Error al consultar' }];
        }
      }),
    );
    setMarcos(Object.fromEntries(resultados));
    setCargando(false);
  }, [roles]);

  const alCambiar = (open: boolean) => {
    setAbierto(open);
    if (open) void cargar();
  };

  /** Marco del rol con sus vistas y acciones resueltas (`null` cuando el id no está en el catálogo). */
  const detalleDeRol = (rolId: string) => {
    const { marco, error } = marcos[rolId] ?? { marco: null };
    return {
      marco,
      error,
      vistas: (marco?.vistas ?? []).map((id) => rutaPorId.get(id) ?? null),
      accionesRol: (marco?.acciones ?? []).map((id) => accionPorId.get(id) ?? null),
    };
  };

  return { abierto, alCambiar, cargando, detalleDeRol };
}
