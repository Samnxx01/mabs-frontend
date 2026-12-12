/** @module Textos de busqueda del modal y las listas filtradas que se pintan. Sin llamadas al backend. */
import { useCallback, useMemo, useState } from 'react';
import type { InventarioConfigTarjeta, InventarioTenantGlobalOpcion, InventarioTenantSuperAdminOpcion } from '@/app/services/inventarioService';
import type { UsuarioOption } from '@/app/services/routesService';
import { FormRow, normalizarIdApi, rowMatchesNeedle, matchesUsuarioNombreCorreo, matchesTenantSuperAdminRow, matchesTenantGlobalRow, tarjetaConfigMatchesNeedle } from '../inventarioFormulariosTenantModalTipos';

interface FiltrosFormulariosOpciones {
  rows: FormRow[];
  totalModulos: number;
  moduloParametrizarMatch: { route?: FormRow | null } | null;
  moduloParametrizarTieneRuta: boolean;
  tarjetasConfig: InventarioConfigTarjeta[];
  saIdsMarcados: string[];
  tenantGlobales: InventarioTenantGlobalOpcion[];
  selectedTenantGlobales: Record<string, boolean>;
  tenantSuperAdmins: InventarioTenantSuperAdminOpcion[];
  usuarios: UsuarioOption[];
}

/** Los usuarios se limitan ademas a las ramas y tenant globales marcados. */
export function useFiltrosFormulariosTenant({ rows, totalModulos, moduloParametrizarMatch, tarjetasConfig, saIdsMarcados, tenantGlobales, selectedTenantGlobales, tenantSuperAdmins, usuarios }: FiltrosFormulariosOpciones) {
  const [needleRutas, setNeedleRutas] = useState('');

  /** Filtro solo para la lista de TenantSuperAdmin (seleccion de rama). */
  const [needleSa, setNeedleSa] = useState('');

  /** Filtro solo para tenant global ya cargados en la rama marcada. */
  const [needleTenantGlobal, setNeedleTenantGlobal] = useState('');

  const [needleUsuario, setNeedleUsuario] = useState('');

  const [needleTarjetasConfig, setNeedleTarjetasConfig] = useState('');

  const limpiarFiltros = useCallback((): void => {
    setNeedleRutas('');
    setNeedleSa('');
    setNeedleTenantGlobal('');
    setNeedleUsuario('');
    setNeedleTarjetasConfig('');
  }, []);

  const filteredTarjetasConfigAuth = useMemo(() => {
    const saSet = new Set(saIdsMarcados.map((id) => normalizarIdApi(id)).filter(Boolean));
    return tarjetasConfig.filter((tarjeta) => {
      if (saSet.size) {
        const saTarjeta = normalizarIdApi(tarjeta.tenantSuperAdminId);
        if (saTarjeta && !saSet.has(saTarjeta)) return false;
      }
      return tarjetaConfigMatchesNeedle(tarjeta, needleTarjetasConfig);
    });
  }, [tarjetasConfig, saIdsMarcados, needleTarjetasConfig]);

  const rutaModuloParametrizar = moduloParametrizarMatch?.route;
  const filteredRutas = useMemo(
    () => {
      const base =
        totalModulos > 0 && rutaModuloParametrizar
          ? rows.filter((r) => r.id === rutaModuloParametrizar.id)
          : rows;
      return base.filter((r) => rowMatchesNeedle(r, needleRutas));
    },
    [totalModulos, rutaModuloParametrizar, rows, needleRutas],
  );

  const filteredTenantGlobales = useMemo(
    () => tenantGlobales.filter((t) => matchesTenantGlobalRow(t, needleTenantGlobal)),
    [tenantGlobales, needleTenantGlobal],
  );

  const filteredTenantSuperAdmins = useMemo(
    () => tenantSuperAdmins.filter((t) => matchesTenantSuperAdminRow(t, needleSa)),
    [tenantSuperAdmins, needleSa],
  );

  const usuariosEnAlcanceMarcado = useMemo(() => {
    const saSet = new Set(saIdsMarcados.map((id) => normalizarIdApi(id)).filter(Boolean));
    const tgMarcados = Object.entries(selectedTenantGlobales)
      .filter(([, v]) => v)
      .map(([k]) => normalizarIdApi(k))
      .filter(Boolean);
    const tgSet = new Set(tgMarcados);
    const hayTgEnRama = tenantGlobales.length > 0;

    return usuarios.filter((u) => {
      const uSa = normalizarIdApi(u.tenantSuperAdmin);
      const uTg = normalizarIdApi(u.tenantGlobal);
      if (saSet.size && uSa && !saSet.has(uSa)) return false;
      if (hayTgEnRama && tgSet.size > 0 && uTg && !tgSet.has(uTg)) return false;
      return true;
    });
  }, [usuarios, saIdsMarcados, selectedTenantGlobales, tenantGlobales.length]);

  const filteredUsuarios = useMemo(
    () => usuariosEnAlcanceMarcado.filter((u) => matchesUsuarioNombreCorreo(u, needleUsuario)),
    [usuariosEnAlcanceMarcado, needleUsuario],
  );

  return {
    needleRutas,
    setNeedleRutas,
    needleSa,
    setNeedleSa,
    needleTenantGlobal,
    setNeedleTenantGlobal,
    needleUsuario,
    setNeedleUsuario,
    needleTarjetasConfig,
    setNeedleTarjetasConfig,
    limpiarFiltros,
    filteredTarjetasConfigAuth,
    filteredRutas,
    filteredTenantGlobales,
    filteredTenantSuperAdmins,
    filteredUsuarios,
  };
}
