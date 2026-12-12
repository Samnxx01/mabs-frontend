import { useCallback, useState, type MutableRefObject } from 'react';
import type { getGobernanzaModuloCatalogoLocal } from '../gobernanzaModulosCatalog';
import type { GobernanzaModuloConfigApi } from '../gobernanzaModuloApiTypes';
import { fetchGobernanzaModuloConfigs } from '../gobernanzaModuloService';

/** Valor del selector que representa una configuración nueva. */
export const CONFIG_NUEVO = '__nuevo__';

type Opciones = {
  moduloSlug: string;
  catalogoLocal: ReturnType<typeof getGobernanzaModuloCatalogoLocal>;
  moduloConfigs: GobernanzaModuloConfigApi[];
  setModuloConfigs: (configs: GobernanzaModuloConfigApi[]) => void;
  aplicarDesdeConfig: (cfg: GobernanzaModuloConfigApi, opts?: { actualizarSlug?: boolean }) => void;
  usuarioEligioNuevoRef: MutableRefObject<boolean>;
  accionesSeleccionInicializadaRef: MutableRefObject<boolean>;
  setEsModoNuevo: (nuevo: boolean) => void;
  setConfigSlug: (slug: string) => void;
  setLabel: (label: string) => void;
  setDescription: (description: string) => void;
  setAccionesPublicadas: (acciones: Array<{ id: string; method: string }>) => void;
  setAccionesSeleccionadas: (seleccion: Record<string, boolean>) => void;
};

/** Elección de la configuración a editar (existente o nueva), por selector, título o descripción. */
export function useSeleccionConfigModuloParametrizar({
  moduloSlug, catalogoLocal, moduloConfigs, setModuloConfigs, aplicarDesdeConfig, usuarioEligioNuevoRef,
  accionesSeleccionInicializadaRef, setEsModoNuevo, setConfigSlug, setLabel, setDescription,
  setAccionesPublicadas, setAccionesSeleccionadas,
}: Opciones) {
  const [cargandoConfigSeleccionada, setCargandoConfigSeleccionada] = useState(false);

  const iniciarConfigNuevo = useCallback(() => {
    usuarioEligioNuevoRef.current = true;
    setEsModoNuevo(true);
    setConfigSlug('');
    setLabel('');
    setDescription('');
    setAccionesPublicadas([]);
    setAccionesSeleccionadas({});
    accionesSeleccionInicializadaRef.current = false;
  }, [usuarioEligioNuevoRef, accionesSeleccionInicializadaRef, setEsModoNuevo, setConfigSlug, setLabel, setDescription, setAccionesPublicadas, setAccionesSeleccionadas]);

  const seleccionarConfig = useCallback(
    async (slug: string) => {
      if (slug === CONFIG_NUEVO || !slug) {
        iniciarConfigNuevo();
        return;
      }
      usuarioEligioNuevoRef.current = false;
      setEsModoNuevo(false);
      setCargandoConfigSeleccionada(true);
      try {
        const configsRes = await fetchGobernanzaModuloConfigs(moduloSlug);
        const configs = Array.isArray(configsRes.configs) ? configsRes.configs : [];
        setModuloConfigs(configs);
        const cfg = configs.find((c) => c.slug === slug) ?? moduloConfigs.find((c) => c.slug === slug);
        if (cfg) aplicarDesdeConfig(cfg);
      } catch {
        const cfg = moduloConfigs.find((c) => c.slug === slug);
        if (cfg) aplicarDesdeConfig(cfg);
      } finally {
        setCargandoConfigSeleccionada(false);
      }
    },
    [moduloSlug, moduloConfigs, aplicarDesdeConfig, iniciarConfigNuevo, usuarioEligioNuevoRef, setEsModoNuevo, setModuloConfigs]
  );

  const seleccionarTitulo = useCallback(
    (titulo: string) => {
      setLabel(titulo);
      const cfg = moduloConfigs.find(
        (c) => String(c.label || '').trim().toLowerCase() === titulo.trim().toLowerCase()
      );
      if (cfg) {
        aplicarDesdeConfig(cfg, { actualizarSlug: true });
        return;
      }
      const cat = catalogoLocal?.label === titulo ? catalogoLocal : null;
      if (cat?.description) setDescription(cat.description);
    },
    [moduloConfigs, catalogoLocal, aplicarDesdeConfig, setLabel, setDescription]
  );

  const seleccionarDescripcion = useCallback(
    (desc: string) => {
      setDescription(desc);
      const cfg = moduloConfigs.find(
        (c) => String(c.description || '').trim() === desc.trim()
      );
      if (cfg) aplicarDesdeConfig(cfg, { actualizarSlug: false });
    },
    [moduloConfigs, aplicarDesdeConfig, setDescription]
  );

  return {
    cargandoConfigSeleccionada,
    iniciarConfigNuevo,
    seleccionarConfig,
    seleccionarTitulo,
    seleccionarDescripcion,
  };
}
