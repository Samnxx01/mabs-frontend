import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { esRolDiosExacto } from '@/app/utils/esDios';
import { filterAlcances } from '@/app/utils/politicaBypass';
import { fetchPoliticaBypassCatalogo, fetchPoliticaBypassFiltrosOpciones, fetchPoliticaBypassSesion, type PoliticaBypassCatalogo, type PoliticaBypassFiltrosOpciones, type PoliticaBypassFiltrosQuery, type PoliticaBypassSesion } from '@/app/services/politicaBypassService';

/** Coordina consulta, filtros y refresco realtime del panel; la selecci?n visual no dispara HTTP. */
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
  const activo = useRef(false);
  const solicitudCatalogo = useRef(0);
  const solicitudFiltros = useRef(0);
  useEffect(() => {
    activo.current = true;
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    const solicitudCatalogoCierre = solicitudCatalogo; const solicitudFiltrosCierre = solicitudFiltros; return () => { activo.current = false; ++solicitudCatalogoCierre.current; ++solicitudFiltrosCierre.current; };
  }, []);

  const filtrosQuery = useMemo<PoliticaBypassFiltrosQuery>(() => ({
    tenantSuperAdminId: filterTenantSA || undefined,
    tenantGlobalId: filterTenantGlobal || undefined,
    usuarioId: filterUsuario || undefined,
    apisDominiosId: filterApisDominios || undefined,
  }), [filterTenantSA, filterTenantGlobal, filterUsuario, filterApisDominios]);
  const filtrosActuales = useRef(filtrosQuery);
  useEffect(() => { filtrosActuales.current = filtrosQuery; }); // Última versión, guardada en un efecto y no durante el render.
  // Al montar y al cambiar un filtro se marca la carga y se limpia el error durante el render; los efectos solo leen.
  const claveFiltros = JSON.stringify([filterTenantSA, filterTenantGlobal, filterUsuario, filterApisDominios]);
  const [clavePrevia, setClavePrevia] = useState<string | null>(null);
  if (clavePrevia !== claveFiltros) { setClavePrevia(claveFiltros); setLoadingFiltros(true); setLoading(true); setError(null); }

  const leerFiltros = useCallback((query: PoliticaBypassFiltrosQuery = {}): Promise<PoliticaBypassFiltrosOpciones | null> => {
    if (!activo.current) return Promise.resolve(null);
    const solicitud = ++solicitudFiltros.current;
    return fetchPoliticaBypassFiltrosOpciones(query)
      .then((filtros) => {
        if (!activo.current || solicitud !== solicitudFiltros.current) return null;
        setFiltrosOpciones(filtros);
        return filtros;
      })
      .catch(() => null)
      .finally(() => { if (activo.current && solicitud === solicitudFiltros.current) setLoadingFiltros(false); });
  }, []);

  /** Lee catálogo y sesión sin marcar la carga ni limpiar el error. */
  const leer = useCallback((silencioso = false): Promise<void> => {
    // Un guardado iniciado en otro scope no puede recargar su catálogo sobre el filtro actual.
    if (!activo.current || filtrosActuales.current !== filtrosQuery) return Promise.resolve();
    const solicitud = ++solicitudCatalogo.current;
    return Promise.all([
      fetchPoliticaBypassCatalogo(filtrosQuery),
      fetchPoliticaBypassSesion(),
    ])
      .then(([cat, ses]) => {
        if (!activo.current || solicitud !== solicitudCatalogo.current || filtrosActuales.current !== filtrosQuery) return;
        setCatalogo(cat);
        setSesion(ses);
        // Leer la selección actual con el setter evita acoplar la carga a cada cambio de pestaña.
        setDominioActivo(actual => cat.dominios?.length && !cat.dominios.some(d => d.dominio === actual)
          ? cat.dominios[0].dominio : actual);
      })
      .catch((e: unknown) => {
        // Un refresco en vivo que falla conserva lo que ya se ve.
        if (silencioso || !activo.current || solicitud !== solicitudCatalogo.current || filtrosActuales.current !== filtrosQuery) return;
        const msg = e instanceof Error ? e.message : 'No se pudo cargar políticas de bypass';
        setError(msg);
      })
      .finally(() => { if (activo.current && solicitud === solicitudCatalogo.current) setLoading(false); });
  }, [filtrosQuery]);

  const cargar = useCallback(async (silencioso = false) => {
    if (!activo.current || filtrosActuales.current !== filtrosQuery) return;
    if (!silencioso) setLoading(true);
    setError(null);
    await leer(silencioso);
  }, [filtrosQuery, leer]);

  useEffect(() => {
    void leerFiltros(filtrosQuery);
  }, [leerFiltros, filtrosQuery, filterTenantSA, filterTenantGlobal, filterUsuario]);

  useEffect(() => {
    void leer();
  }, [leer]);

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

  return { catalogo, sesion, filtrosOpciones, loading, loadingFiltros, error, dominioActivo, setDominioActivo, filterTenantSA, setFilterTenantSA, filterTenantGlobal, setFilterTenantGlobal, filterUsuario, setFilterUsuario, filterApisDominios, setFilterApisDominios, filtrosQuery, cargar, canEditDios, alcancesCatalogo, dominioSeleccionado };
}
