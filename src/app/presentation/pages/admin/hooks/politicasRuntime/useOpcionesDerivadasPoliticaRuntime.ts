import { useCallback, useMemo } from 'react';
import type { PoliticaRuntimeOpciones, PoliticaRuntimeBypassAlcanceOpcion } from '@/app/services/politicasRuntimeService';
import type { PoliticaBypassPipeline } from '@/app/services/politicaBypassService';

/**
 * Listas derivadas de las opciones de políticas runtime (catálogos, pipelines, motores de evento, rutas y acciones).
 * Son funciones puras de `opcionesRuntime`: no leen ni escriben el formulario.
 * @param opcionesRuntime Opciones recibidas del servidor (null mientras no llegan).
 * @returns Catálogos listos para pintar y los resolutores de etiquetas de pipeline y motor de evento.
 */
export function useOpcionesDerivadasPoliticaRuntime(opcionesRuntime: PoliticaRuntimeOpciones | null) {
  const catalogoTiposBD = useMemo(
    () => opcionesRuntime?.catalogoTipos ?? [],
    [opcionesRuntime?.catalogoTipos]
  );

  const catalogoEfectosBD = useMemo(
    () => opcionesRuntime?.catalogoEfectos ?? [],
    [opcionesRuntime?.catalogoEfectos]
  );

  const catalogoReferenciasBD = useMemo(
    () => opcionesRuntime?.catalogoReferencias ?? [],
    [opcionesRuntime?.catalogoReferencias],
  );

  const catalogoComportamientosBD = useMemo(
    () => opcionesRuntime?.catalogoComportamientos ?? [],
    [opcionesRuntime?.catalogoComportamientos],
  );

  const catalogoSemanticasBD = useMemo(
    () => opcionesRuntime?.catalogoSemanticaMotor ?? [],
    [opcionesRuntime?.catalogoSemanticaMotor],
  );

  const motorSemanticasOpciones = useMemo(
    () => opcionesRuntime?.motorSemanticas ?? [],
    [opcionesRuntime?.motorSemanticas],
  );

  const apisDominiosCatalogo = useMemo(
    () => opcionesRuntime?.apisDominios ?? [],
    [opcionesRuntime?.apisDominios]
  );

  const bypassAlcancesOpciones = useMemo(
    () => opcionesRuntime?.bypassAlcances ?? [],
    [opcionesRuntime?.bypassAlcances],
  );

  const pipelineOpciones = useMemo(() => (
    (opcionesRuntime?.bypassPipelines ?? [])
      .map((pipeline) => ({
        nombre: String(pipeline.nombre || '').trim().toUpperCase(),
        label: String(pipeline.label || pipeline.nombre || '').trim(),
        referencia: String(pipeline.referencia || '').trim().toUpperCase(),
        descripcion: String(pipeline.descripcion || '').trim(),
        orden: Number(pipeline.orden ?? 0),
      }))
      .filter((pipeline) => pipeline.nombre)
      .sort((a, b) => a.orden - b.orden || a.label.localeCompare(b.label))
  ), [opcionesRuntime?.bypassPipelines]);

  const normalizarPipelineMotorEvento = useCallback((value?: string | null): PoliticaBypassPipeline => {
    const key = String(value || '').trim().toUpperCase();
    if (key && pipelineOpciones.some((pipeline) => pipeline.nombre === key)) return key;
    return pipelineOpciones[0]?.nombre || key;
  }, [pipelineOpciones]);

  const etiquetaPipeline = useCallback((value?: string | null): string => {
    const key = normalizarPipelineMotorEvento(value);
    return pipelineOpciones.find((pipeline) => pipeline.nombre === key)?.label || key;
  }, [normalizarPipelineMotorEvento, pipelineOpciones]);

  const motorEventosPorPipeline = useMemo(() => {
    const grupos = new Map<PoliticaBypassPipeline, PoliticaRuntimeBypassAlcanceOpcion[]>(
      pipelineOpciones.map((pipeline) => [pipeline.nombre, []])
    );
    for (const item of bypassAlcancesOpciones) {
      const pipeline = normalizarPipelineMotorEvento(item.pipeline);
      if (!grupos.has(pipeline)) grupos.set(pipeline, []);
      grupos.get(pipeline)!.push(item);
    }
    return grupos;
  }, [bypassAlcancesOpciones, normalizarPipelineMotorEvento, pipelineOpciones]);

  const motorEventoPlaceholder = useMemo(() => {
    const ejemplos = bypassAlcancesOpciones.slice(0, 2).map((item) => item.etiqueta || item.nombre);
    return ejemplos.length ? `Ej: ${ejemplos.join(', ')}` : 'Selecciona motor evento por etiqueta';
  }, [bypassAlcancesOpciones]);

  const etiquetaMotorEvento = useCallback((nombre: string): string => {
    const key = nombre.trim().toUpperCase();
    const item = bypassAlcancesOpciones.find((i) => (i.nombre || i.alcance) === key);
    return item?.etiqueta || item?.label || key;
  }, [bypassAlcancesOpciones]);

  const rutasCatalogo = useMemo(
    () => opcionesRuntime?.rutas ?? [],
    [opcionesRuntime?.rutas]
  );

  const accionesCatalogo = useMemo(
    () => opcionesRuntime?.acciones ?? [],
    [opcionesRuntime?.acciones]
  );

  return {
    catalogoTiposBD, catalogoEfectosBD, catalogoReferenciasBD, catalogoComportamientosBD, catalogoSemanticasBD,
    motorSemanticasOpciones, apisDominiosCatalogo, bypassAlcancesOpciones, pipelineOpciones, normalizarPipelineMotorEvento,
    etiquetaPipeline, motorEventosPorPipeline, motorEventoPlaceholder, etiquetaMotorEvento, rutasCatalogo, accionesCatalogo,
  };
}
