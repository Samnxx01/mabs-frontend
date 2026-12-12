import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { fetchGobernanzaModuloOperativo } from '@/app/presentation/pages/admin/gobernanza/gobernanzaModuloService';
import { GOBERNANZA_TIPO_SECTION_EMPRESAS } from '@/app/presentation/pages/admin/gobernanza/gobernanzaTipoSectionConstants';
import { buildAccionesHubDesdeConfigsClient } from '@/app/presentation/pages/admin/gobernanza/gobernanzaModuloMenuMappers';
import { EmpresasTab, buildTabsFromOperativo } from './parametrizacionCorporativaTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de ParametrizacionCorporativa. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useParametrizacionCorporativa() {
  const { pathname } = useLocation();

  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState('');

  const [dynamicTabs, setDynamicTabs] = useState<EmpresasTab[]>([]);

  const [parentRoutePath, setParentRoutePath] = useState('');

  const [hubTitle, setHubTitle] = useState('');

  const [hubDescription, setHubDescription] = useState('');


  const loadTabsFromParametrizacion = useCallback(async (menuPath: string): Promise<EmpresasTab[]> => {
    const res = await fetchGobernanzaModuloOperativo({
      section: 'corporativo',
      menuPath,
      hubOperaciones: true,
      tipoSection: GOBERNANZA_TIPO_SECTION_EMPRESAS,
    });

    const configs = Array.isArray(res.configs) ? res.configs : [];
    let acciones = Array.isArray(res.acciones) ? res.acciones : [];
    if (!acciones.length && configs.length) {
      acciones = buildAccionesHubDesdeConfigsClient(configs, menuPath);
    }

    const tabs = buildTabsFromOperativo(configs, acciones);
    setParentRoutePath(String(res.modulo?.menuPath || menuPath).trim());
    setHubTitle(String(res.modulo?.nombre || res.modulo?.label || '').trim());
    setHubDescription(String(res.modulo?.description || '').trim());
    return tabs;
  }, []);


  useEffect(() => {
    let active = true;

    const loadDynamicTabs = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const nextTabs = await loadTabsFromParametrizacion(pathname);
        if (!active) return;

        setDynamicTabs(nextTabs);
        setActiveTab((current) => {
          if (current && nextTabs.some((tab) => tab.value === current)) return current;
          const byPath = nextTabs.find((tab) => tab.path && tab.path === pathname);
          return byPath?.value || nextTabs[0]?.value || '';
        });
      } catch (error) {
        console.error('Error cargando menú empresas desde gobernanzaModuloConfigs:', error);
        if (!active) return;
        setDynamicTabs([]);
        setActiveTab('');
        setParentRoutePath('');
        setHubTitle('');
        setHubDescription('');
        setLoadError(error instanceof Error ? error.message : 'No se pudo cargar la parametrización');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadDynamicTabs();

    return () => {
      active = false;
    };
  }, [pathname, loadTabsFromParametrizacion]);


  const visibleTabs = useMemo(() => dynamicTabs, [dynamicTabs]);

  const activeTabConfig = useMemo(
    () => visibleTabs.find((tab) => tab.value === activeTab) || visibleTabs[0] || null,
    [activeTab, visibleTabs],
  );


  const handleTabChange = (value: string) => {
    const selectedTab = visibleTabs.find((tab) => tab.value === value);
    setActiveTab(value);
    if (selectedTab?.path) {
      window.history.replaceState(window.history.state, '', selectedTab.path);
    }
  };


  // La pestaña activa sigue a la ruta (durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([activeTab, parentRoutePath, pathname, visibleTabs], () => {
    if (!visibleTabs.length || !activeTab) return;

    if (parentRoutePath && pathname === parentRoutePath) {
      const firstTabValue = visibleTabs[0]?.value || '';
      if (firstTabValue && firstTabValue !== activeTab) {
        setActiveTab(firstTabValue);
      }
      return;
    }

    const matchedTab = visibleTabs.find((tab) => tab.path && tab.path === pathname);
    if (matchedTab && matchedTab.value !== activeTab) {
      setActiveTab(matchedTab.value);
    }
  }, { incluirMontaje: true });


  useEffect(() => {
    if (!activeTabConfig?.path || !activeTab) return;
    if (parentRoutePath && pathname === parentRoutePath) return;
    if (pathname === activeTabConfig.path) return;

    window.history.replaceState(window.history.state, '', activeTabConfig.path);
  }, [activeTab, activeTabConfig?.path, parentRoutePath, pathname]);

  return {
    visibleTabs,
    activeTabConfig,
    handleTabChange,
    loading,
    loadError,
    activeTab,
    hubTitle,
    hubDescription,
  };
}
