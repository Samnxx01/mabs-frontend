import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { esRolDiosExacto } from '@/app/utils/esDios';
import {
  actualizarPoliticaBypassRoles,
  fetchPoliticaBypassCatalogo,
  fetchPoliticaBypassFiltrosOpciones,
  fetchPoliticaBypassSesion,
  type PoliticaBypassAlcanceItem,
  type PoliticaBypassCatalogo,
  type PoliticaBypassFiltrosOpciones,
  type PoliticaBypassFiltrosQuery,
  type PoliticaBypassSesion,
} from '@/app/services/politicaBypassService';

function isPoliticaBypassAlcanceItem(
  item: PoliticaBypassAlcanceItem | null | undefined
): item is PoliticaBypassAlcanceItem {
  return Boolean(item && String(item.alcance || '').trim());
}

export function filterAlcances(
  items: (PoliticaBypassAlcanceItem | null | undefined)[] | null | undefined
): PoliticaBypassAlcanceItem[] {
  return (items ?? []).filter(isPoliticaBypassAlcanceItem);
}

interface RolesEditorOptions {
  alcance: string;
  roles: string[];
  scope: PoliticaBypassFiltrosQuery;
  onSaved: () => void;
}

export function usePoliticaBypassRolesEditor({ alcance, roles, scope, onSaved }: RolesEditorOptions) {
  const [draft, setDraft] = useState(roles.join(', '));
  const [saving, setSaving] = useState(false);

  // Depende del contenido y no de la referencia: una recarga en vivo no borra lo escrito si los roles no cambiaron.
  const rolesTexto = roles.join(', ');
  useEffect(() => {
    setDraft(rolesTexto);
  }, [rolesTexto]);

  const guardar = async () => {
    const parsed = draft
      .split(/[,;\s]+/)
      .map((r) => r.trim().toUpperCase())
      .filter(Boolean);
    setSaving(true);
    try {
      await actualizarPoliticaBypassRoles(alcance, parsed, scope);
      toast.success(`Roles actualizados para ${alcance}`);
      onSaved();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al guardar roles';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return { draft, setDraft, saving, guardar };
}

export function usePoliticaBypassPanel() {
  const [catalogo, setCatalogo] = useState<PoliticaBypassCatalogo | null>(null);
  const [sesion, setSesion] = useState<PoliticaBypassSesion | null>(null);
  const [filtrosOpciones, setFiltrosOpciones] = useState<PoliticaBypassFiltrosOpciones | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingFiltros, setLoadingFiltros] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dominioActivo, setDominioActivo] = useState<string>('RUTAS');
  const [filterTenantSA, setFilterTenantSA] = useState('');
  const [filterTenantGlobal, setFilterTenantGlobal] = useState('');
  const [filterUsuario, setFilterUsuario] = useState('');
  const [filterApisDominios, setFilterApisDominios] = useState('');

  const filtrosQuery = useMemo<PoliticaBypassFiltrosQuery>(() => ({
    tenantSuperAdminId: filterTenantSA || undefined,
    tenantGlobalId: filterTenantGlobal || undefined,
    usuarioId: filterUsuario || undefined,
    apisDominiosId: filterApisDominios || undefined,
  }), [filterTenantSA, filterTenantGlobal, filterUsuario, filterApisDominios]);

  const cargarFiltros = useCallback(async (query: PoliticaBypassFiltrosQuery = {}) => {
    setLoadingFiltros(true);
    try {
      const filtros = await fetchPoliticaBypassFiltrosOpciones(query);
      setFiltrosOpciones(filtros);
      return filtros;
    } catch {
      return null;
    } finally {
      setLoadingFiltros(false);
    }
  }, []);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    setError(null);
    try {
      const [cat, ses] = await Promise.all([
        fetchPoliticaBypassCatalogo(filtrosQuery),
        fetchPoliticaBypassSesion(),
      ]);
      setCatalogo(cat);
      setSesion(ses);
      if (cat.dominios?.length && !cat.dominios.some((d) => d.dominio === dominioActivo)) {
        setDominioActivo(cat.dominios[0].dominio);
      }
    } catch (e: unknown) {
      // Un refresco en vivo que falla conserva lo que ya se ve.
      if (silencioso) return;
      const msg = e instanceof Error ? e.message : 'No se pudo cargar políticas de bypass';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [dominioActivo, filtrosQuery]);

  useEffect(() => {
    void cargarFiltros(filtrosQuery);
  }, [cargarFiltros, filterTenantSA, filterTenantGlobal, filterUsuario]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  useGobernanzaRealtime(() => cargar(true));

  const canEditDios = esRolDiosExacto(sesion?.rol);

  const alcancesCatalogo = useMemo(
    () => filterAlcances(catalogo?.alcances),
    [catalogo?.alcances]
  );

  const dominioSeleccionado = useMemo(() => {
    const grupo = catalogo?.dominios?.find((d) => d.dominio === dominioActivo) ?? null;
    if (!grupo) return null;
    return {
      ...grupo,
      alcances: filterAlcances(grupo.alcances),
    };
  }, [catalogo?.dominios, dominioActivo]);

  return {
    catalogo,
    sesion,
    filtrosOpciones,
    loading,
    loadingFiltros,
    error,
    dominioActivo,
    setDominioActivo,
    filterTenantSA,
    setFilterTenantSA,
    filterTenantGlobal,
    setFilterTenantGlobal,
    filterUsuario,
    setFilterUsuario,
    filterApisDominios,
    setFilterApisDominios,
    filtrosQuery,
    cargar,
    canEditDios,
    alcancesCatalogo,
    dominioSeleccionado,
  };
}
