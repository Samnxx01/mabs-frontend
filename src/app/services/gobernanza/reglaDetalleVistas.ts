/**
 * Filtros puros de las vistas de una regla DIOS.
 */
import type { RecursoVista } from '@/app/services/reglasGobernanzaDiosService';

/** Filtra por path, nombre o componente. */
export const filtrarVistasDeRegla = (vistas: RecursoVista[], buscar: string): RecursoVista[] => {
  const q = buscar.trim().toLowerCase();
  if (!q) return vistas;
  return vistas.filter(
    (v) =>
      (v.path ?? '').toLowerCase().includes(q) ||
      (v.name ?? '').toLowerCase().includes(q) ||
      (v.component ?? '').toLowerCase().includes(q),
  );
};

/** Ids utilizables de las vistas (se descartan las que no tienen). */
export const idsDeVistas = (vistas: RecursoVista[]): string[] =>
  vistas.map((v) => v._id ?? v.iud ?? '').filter(Boolean);
