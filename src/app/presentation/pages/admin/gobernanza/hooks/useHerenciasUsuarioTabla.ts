import { useMemo, useState } from 'react';
import {
  TODOS,
  crearEtiquetadorTenant,
  filtrarFilasHerencia,
  idDeReferencia,
  normalizarFilaHerencia,
  opcionesTenantDeFilas,
  opcionesUsuarioDeFilas,
  paginarFilas,
  type HerenciaCruda,
} from '@/app/services/gobernanza/herenciasUsuarioTablaService';
import { useParametrosGobernanzaCtx } from '../ParametrosGobernanzaCtx';
import { pickArray } from '../parametrosGobernanzaPureHelpers';

export const TAMANOS_PAGINA = [10, 25, 50];

/**
 * Estado de la tabla de herencias por usuario: filas del contexto de gobernanza, filtros,
 * paginación y filas expandidas.
 * @returns Datos listos para pintar y las acciones de la tabla.
 */
export function useHerenciasUsuarioTabla() {
  const { resultData, getFieldValue, tenantGlobales, tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters } =
    useParametrosGobernanzaCtx();

  const raw = resultData?.['perm-listar-herencias'];
  const herenciaListarId = String(getFieldValue('perm-listar-herencias', 'herenciaAsociada') || '').trim();

  const etiquetaTenant = useMemo(
    () => crearEtiquetadorTenant(tenantGlobales, [...(tenantSuperAdminsJerarquiaCounters || []), ...(jerarquiaSaCounters || [])]),
    [tenantGlobales, tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters],
  );

  const filas = useMemo(() => {
    let rows = pickArray(raw, ['herencias', 'data', 'items']) as HerenciaCruda[];
    if (herenciaListarId) {
      rows = rows.filter((row) => idDeReferencia(row) === herenciaListarId);
    }
    return rows.flatMap((row) => normalizarFilaHerencia(row, etiquetaTenant));
  }, [raw, herenciaListarId, etiquetaTenant]);

  const [tenantSel, setTenantSel] = useState(TODOS);
  const [usuarioSel, setUsuarioSel] = useState(TODOS);
  const [busqueda, setBusqueda] = useState('');
  const [tamano, setTamano] = useState(TAMANOS_PAGINA[0]);
  const [pagina, setPagina] = useState(1);
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set());

  const tenants = useMemo(() => opcionesTenantDeFilas(filas), [filas]);
  const usuarios = useMemo(() => opcionesUsuarioDeFilas(filas, tenantSel), [filas, tenantSel]);
  const filtradas = useMemo(
    () => filtrarFilasHerencia(filas, { tenantSel, usuarioSel, busqueda }),
    [filas, tenantSel, usuarioSel, busqueda],
  );
  const { totalPaginas, paginaActual, desde, visibles } = paginarFilas(filtradas, pagina, tamano);

  // Cualquier cambio de filtro, tamaño o resultado vuelve a la primera página; al cambiar de tenant se limpia el usuario.
  // Se ajusta durante el render comparando con los valores anteriores (sin efectos): evita un render intermedio con la página vieja.
  const [anteriores, setAnteriores] = useState({ tenantSel, usuarioSel, busqueda, tamano, total: filas.length });
  if (anteriores.tenantSel !== tenantSel || anteriores.usuarioSel !== usuarioSel || anteriores.busqueda !== busqueda
    || anteriores.tamano !== tamano || anteriores.total !== filas.length) {
    setAnteriores({ tenantSel, usuarioSel, busqueda, tamano, total: filas.length });
    setPagina(1);
    if (anteriores.tenantSel !== tenantSel) setUsuarioSel(TODOS);
  }
  // Un tenant elegido que ya no existe en las filas vuelve a «todos».
  if (tenantSel !== TODOS && !tenants.some((t) => t.clave === tenantSel)) setTenantSel(TODOS);

  /** Expande o colapsa el detalle de vistas de una fila. */
  const alternar = (id: string): void =>
    setAbiertas((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  /** Quita tenant, usuario y búsqueda. */
  const limpiarFiltros = (): void => {
    setTenantSel(TODOS);
    setUsuarioSel(TODOS);
    setBusqueda('');
  };

  return {
    filas, filtradas, visibles, tenants, usuarios,
    tenantSel, setTenantSel, usuarioSel, setUsuarioSel, busqueda, setBusqueda,
    tamano, setTamano, setPagina, totalPaginas, paginaActual, desde,
    abiertas, alternar, limpiarFiltros,
  };
}
