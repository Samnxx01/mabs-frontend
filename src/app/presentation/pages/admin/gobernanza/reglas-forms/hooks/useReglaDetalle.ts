import { useMemo, useState } from 'react';
import { filtrarVistasDeRegla, idsDeVistas } from '@/app/services/gobernanza/reglaDetalleVistas';
import type { RecursoVista } from '@/app/services/reglasGobernanzaDiosService';

export type ReglaDetalleTab = 'vistas' | 'acciones' | 'contexto';

/**
 * Buscador de la tabla de vistas y estado de «todas seleccionadas».
 * @param vistas Vistas de la regla.
 * @param selectedIds Selección activa, o undefined si la tabla es de solo lectura.
 */
export function useTablaVistasRegla(vistas: RecursoVista[], selectedIds?: Set<string>) {
  const [buscar, setBuscar] = useState('');
  const filtradas = useMemo(() => filtrarVistasDeRegla(vistas, buscar), [vistas, buscar]);
  const allFilteredIds = useMemo(() => idsDeVistas(filtradas), [filtradas]);
  const allSelected =
    Boolean(selectedIds) &&
    allFilteredIds.length > 0 &&
    allFilteredIds.every((id) => selectedIds!.has(id));
  return { buscar, setBuscar, filtradas, allFilteredIds, allSelected };
}

/**
 * Pestaña activa del detalle; si hay selección de vistas activa, salta a «Vistas».
 * @param seleccion Configuración de selección (su identidad dispara el salto).
 */
export function useTabReglaDetalle(seleccion: unknown) {
  const [tab, setTab] = useState<ReglaDetalleTab>('vistas');
  // Salta a «Vistas» cuando cambia la selección (ajuste durante el render comparando con la anterior, sin efecto).
  const [seleccionAnterior, setSeleccionAnterior] = useState(seleccion);
  if (seleccionAnterior !== seleccion) {
    setSeleccionAnterior(seleccion);
    if (seleccion) setTab('vistas');
  }
  return { tab, setTab };
}
