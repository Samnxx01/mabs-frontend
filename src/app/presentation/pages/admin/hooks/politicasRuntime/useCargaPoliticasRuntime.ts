import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { fetchPoliticasRuntimeCatalogo, fetchPoliticasRuntimeOpciones, type PoliticaRuntime, type PoliticaRuntimeOpciones } from '@/app/services/politicasRuntimeService';
import { fetchCatalogoPipeline, type PoliticaBypassPipelineItem } from '@/app/services/politicaBypassService';
import { fetchCatalogoMotorEventosSg, type CatalogoMotorEventoSgItem } from '@/app/services/catalogoSegmentadoService';

/**
 * Carga de datos del panel de políticas runtime: lista de políticas, opciones de catálogo, motores de evento Sg
 * y pipelines. La lista se pide al montar; los catálogos de motores y pipelines los pide quien los necesita.
 * @returns Los datos cargados, el indicador de carga y las funciones para recargarlos.
 */
export function useCargaPoliticasRuntime() {
  const [politicas, setPoliticas] = useState<PoliticaRuntime[]>([]);
  const [opcionesRuntime, setOpcionesRuntime] = useState<PoliticaRuntimeOpciones | null>(null);
  const [loading, setLoading] = useState(true);
  const [catalogoMotorEventosSg, setCatalogoMotorEventosSg] = useState<CatalogoMotorEventoSgItem[]>([]);
  const [catalogoPipelineItems, setCatalogoPipelineItems] = useState<PoliticaBypassPipelineItem[]>([]);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const [catalogo, opciones] = await Promise.all([
        fetchPoliticasRuntimeCatalogo(),
        fetchPoliticasRuntimeOpciones(),
      ]);
      setPoliticas(catalogo);
      setOpcionesRuntime(opciones);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cargar políticas runtime');
    } finally {
      setLoading(false);
    }
  }, []);

  const cargarMotorEventosSg = useCallback(async () => {
    try {
      const items = await fetchCatalogoMotorEventosSg();
      setCatalogoMotorEventosSg(items);
    } catch {
      // silencioso: la colección puede estar vacía en entornos nuevos
    }
  }, []);

  const cargarCatalogoPipeline = useCallback(async () => {
    try {
      const items = await fetchCatalogoPipeline();
      setCatalogoPipelineItems(items);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cargar el catálogo de pipelines');
    }
  }, []);

  /** Recarga solo catálogos/opciones (tipos, efectos, rutas…) sin tocar la lista de políticas ni el formulario. */
  const recargarOpcionesCatalogo = useCallback(async () => {
    try {
      const opciones = await fetchPoliticasRuntimeOpciones();
      setOpcionesRuntime(opciones);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo actualizar el catálogo');
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargar();
  }, [cargar]);

  return {
    politicas, opcionesRuntime, setOpcionesRuntime, loading, catalogoMotorEventosSg, catalogoPipelineItems,
    cargar, cargarMotorEventosSg, cargarCatalogoPipeline, recargarOpcionesCatalogo,
  };
}
