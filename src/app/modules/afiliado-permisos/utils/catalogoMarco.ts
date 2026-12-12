/**
 * Agrupación y textos del catálogo del techo de permisos.
 */
import type { Route } from '@/app/services/routesService';
import { SUGERENCIAS_AFILIADO } from '../constants/catalog-filters';

/** Agrupa las rutas por el primer segmento significativo de su path, ordenadas por nombre de módulo. */
export const agruparRutasPorModulo = (rutas: Route[]): Array<[string, Route[]]> => {
  const grupos = new Map<string, Route[]>();
  for (const ruta of rutas) {
    const segmentos = String(ruta.path || '').split('/').filter(Boolean);
    const moduloPath = segmentos.find((segmento) => !['admin', 'app', 'dashboard'].includes(segmento.toLowerCase()));
    const modulo = String(moduloPath || ruta.layout || ruta.component || 'General')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (letra) => letra.toUpperCase());
    grupos.set(modulo, [...(grupos.get(modulo) ?? []), ruta]);
  }
  return [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'));
};

/** Indica si la ruta es de las habituales para un afiliado. */
export const esRutaSugerida = (ruta: Route): boolean => SUGERENCIAS_AFILIADO.test(`${ruta.path} ${ruta.name}`);

/** Explicación de por qué la lista de acciones está vacía. */
export const mensajeSinAcciones = (accionesTotal: number, filtroAcciones: string): string => {
  if (accionesTotal === 0) {
    return 'No hay acciones HTTP en el catálogo. Créelas en Gestión de rutas o verifique el backend.';
  }
  return filtroAcciones.trim()
    ? `Ninguna acción coincide con «${filtroAcciones}». Hay ${accionesTotal} en catálogo — limpie el filtro.`
    : 'Sin acciones visibles. Use «Marcar visibles».';
};
