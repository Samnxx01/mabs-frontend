import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { esUsuarioDios } from '@/app/utils/esDios';
import { getJerarquiaUsuarios } from '@/app/services/tenantUsuariosService';
import { totalUsuariosAlcances } from '@/app/services/gobernanza/conteosGobernanza';
import {
  idsUsuariosNoAsignables,
  opcionesUsuariosEnArbol,
  type FilaUsuarioNoPrincipal,
  type FilaUsuarioSa,
  type OpcionUsuarioArbol,
} from '@/app/services/gobernanza/usuariosPrincipalesAlcance';
import {
  buildDiosReglaAlcancesPayload,
  getUsuariosParametrizablesSa,
  type DiosReglaSaMeta,
} from '../diosReglaAlcanceHelpers';
import { formatSaTenantJerarquiaSelectLabel } from '../SaJerarquiaUsuariosPanel';

interface Opciones {
  endpointId: string;
  disabled: boolean;
  metas: DiosReglaSaMeta[];
  jwtSaId: string;
  tenantsSel: string[];
  usuariosPorTenantSel: Record<string, string[]>;
  onTenantsChange: (endpointId: string, tenantIds: string[]) => void;
  onUsuariosChange: (endpointId: string, saId: string, userIds: string[]) => void;
  resolveDominioSa?: (saId: string) => string;
}

/**
 * Opciones de tenants SuperAdmin (agrupadas por dominio), usuarios asignables y autoselección del usuario único.
 * @returns Datos derivados y el manejador de cambio de tenants.
 */
export function useDiosReglaAlcanceTenants({
  endpointId, disabled, metas, jwtSaId, tenantsSel, usuariosPorTenantSel,
  onTenantsChange, onUsuariosChange, resolveDominioSa,
}: Opciones) {
  // Los usuarios marcados como principales no se listan para asignarles la regla.
  const [principalIds, setPrincipalIds] = useState<Set<string>>(new Set());
  // Usuarios de la jerarquía: dan el árbol (principal → hijos y miembros) y completan los que el tenant no trae.
  const [filasJerarquia, setFilasJerarquia] = useState<FilaUsuarioNoPrincipal[]>([]);
  const { user: usuarioSesion } = useAuth();
  const correoSesion = String((usuarioSesion as { correo?: unknown } | null)?.correo || '').trim().toLowerCase();
  useEffect(() => {
    let activo = true;
    getJerarquiaUsuarios({ forceRefresh: true })
      .then((res) => {
        if (!activo) return;
        const filas = (res?.usuariosPorNivel?.sa ?? []) as FilaUsuarioSa[];
        setPrincipalIds(idsUsuariosNoAsignables(filas, correoSesion, esUsuarioDios(usuarioSesion)));
        setFilasJerarquia(filas as FilaUsuarioNoPrincipal[]);
      })
      .catch(() => { if (activo) { setPrincipalIds(new Set()); setFilasJerarquia([]); } });
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la jerarquía se pide una sola vez al montar; reaccionar al correo de sesión repetiría la petición
  }, []);

  const metaById = useMemo(() => {
    const map = new Map(metas.map((m) => [String(m.id), m]));
    const jwtSa = String(jwtSaId || '').trim();
    if (jwtSa && !map.has(jwtSa)) {
      map.set(jwtSa, { id: jwtSa });
    }
    return map;
  }, [metas, jwtSaId]);

  const tenantOptions = useMemo(
    () =>
      Array.from(metaById.values()).map((meta) => ({
        value: String(meta.id),
        label: formatSaTenantJerarquiaSelectLabel(meta),
      })),
    [metaById],
  );

  const selectedTenants = useMemo(
    () => tenantsSel.map((id) => String(id || '').trim()).filter(Boolean),
    [tenantsSel],
  );

  const dominioAncla = useMemo(() => {
    if (!selectedTenants.length || !resolveDominioSa) return '';
    return resolveDominioSa(selectedTenants[0]);
  }, [selectedTenants, resolveDominioSa]);

  const tenantOptionsFiltradas = useMemo(() => {
    if (!resolveDominioSa || !dominioAncla || selectedTenants.length === 0) {
      return tenantOptions;
    }
    return tenantOptions.filter((o) => resolveDominioSa(o.value) === dominioAncla);
  }, [tenantOptions, resolveDominioSa, dominioAncla, selectedTenants.length]);

  // Un tenant con un solo usuario parametrizable lo selecciona solo.
  useEffect(() => {
    if (disabled || !selectedTenants.length) return;
    for (const saId of selectedTenants) {
      const meta = metaById.get(saId);
      const usuarios = getUsuariosParametrizablesSa(meta);
      const current = usuariosPorTenantSel[saId] ?? [];
      // Solo se autoselecciona si aún no hay elección: no debe pisar al usuario que se eligió del árbol.
      if (usuarios.length === 1 && current.length === 0) {
        onUsuariosChange(endpointId, saId, [usuarios[0].id]);
      }
    }
  }, [disabled, endpointId, selectedTenants, metaById, usuariosPorTenantSel, onUsuariosChange]);

  /** Usuarios del tenant en árbol; vacío si la jerarquía no los trae (se usan entonces los del selector del tenant). */
  const opcionesArbolDe = (saId: string): OpcionUsuarioArbol[] => opcionesUsuariosEnArbol(filasJerarquia, correoSesion, saId, esUsuarioDios(usuarioSesion));

  const handleTenantsChange = (nextTenantIds: string[]) => {
    const prevSet = new Set(selectedTenants);
    onTenantsChange(endpointId, nextTenantIds);
    for (const saId of nextTenantIds) {
      if (prevSet.has(saId)) continue;
      const meta = metaById.get(saId);
      const users = getUsuariosParametrizablesSa(meta);
      if (users.length === 1) {
        onUsuariosChange(endpointId, saId, [users[0].id]);
      }
    }
  };

  const previewAlcances = buildDiosReglaAlcancesPayload(selectedTenants, usuariosPorTenantSel, metaById);

  return {
    principalIds,
    opcionesArbolDe,
    metaById,
    selectedTenants,
    dominioAncla,
    tenantOptionsFiltradas,
    handleTenantsChange,
    previewAlcances,
    totalUsuarios: totalUsuariosAlcances(previewAlcances),
  };
}
