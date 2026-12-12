import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';
import { presentarDecisionPolitica } from '@/app/services/seguridad/presentacionDecisionPolitica';

/** Elemento de catálogo vigente: solo se descarta cuando `activo` es explícitamente falso. */
const vigentes = <T extends { activo?: boolean }>(items: T[]): T[] => items.filter((i) => i.activo !== false);

/**
 * Datos derivados y acciones propias del diálogo de política runtime. El estado principal sigue en
 * `usePoliticasRuntimePanel`; aquí solo se prepara lo que el diálogo pinta.
 *
 * @param estado Estado entregado por `usePoliticasRuntimePanel`.
 */
export function useVistaPoliticaDialog(estado: PoliticasRuntimePanelEstado) {
  const { catalogoTiposBD, catalogoEfectosBD, catalogoReferenciasBD, pipelineOpciones, motorEventosPorPipeline, motorEvento, seleccionarMotorEvento, accionesCatalogo, accionIds, rutaSeleccionada, decision, bypassAlcancesOpciones, normalizarPipelineMotorEvento, etiquetaPipeline, creandoNueva, politicaEditId, creandoPorCambioCodigo, setFormOpen, setCreandoNueva, setCatalogoTipoEfectoTab, setCatalogoTipoEfectoOpen, setItemDraft } = estado;

  /** Abre el catálogo de tipos y efectos en la pestaña de códigos, sin borrador previo. */
  const abrirCatalogoBypass = (): void => {
    setCatalogoTipoEfectoTab('CODIGO');
    setCatalogoTipoEfectoOpen(true);
    setItemDraft(null);
  };

  /** Al cerrar el formulario se abandona el modo de creación. */
  const cambiarApertura = (open: boolean): void => {
    setFormOpen(open);
    if (!open) setCreandoNueva(false);
  };

  /** Eventos de motor agrupados por pipeline, indicando el seleccionado. */
  const gruposMotorEvento = pipelineOpciones.map((pipeline) => ({
    nombre: pipeline.nombre,
    label: pipeline.label,
    eventos: (motorEventosPorPipeline.get(pipeline.nombre) ?? []).map((item) => {
      const nombre = item.nombre || item.alcance;
      return { nombre, etiqueta: item.etiqueta || item.label, descripcion: item.descripcion, activo: motorEvento === nombre };
    }),
  }));

  /** Enter o espacio seleccionan la tarjeta de evento, como un botón. */
  const alPulsarTeclaEvento = (tecla: { key: string; preventDefault: () => void }, nombre: string): void => {
    if (tecla.key === 'Enter' || tecla.key === ' ') {
      tecla.preventDefault();
      seleccionarMotorEvento(nombre);
    }
  };

  /** Eventos de motor para el selector, con el nombre visible de su pipeline. */
  const opcionesMotorEvento = bypassAlcancesOpciones.map((item) => {
    const nombre = item.nombre || item.alcance;
    const pipeline = normalizarPipelineMotorEvento(item.pipeline);
    return { nombre, pipeline: etiquetaPipeline(pipeline), etiqueta: item.etiqueta || item.label || nombre };
  });

  return {
    opcionesMotorEvento,
    /** Verdadero mientras guardar vaya a crear una política en vez de actualizar la abierta. */
    esNueva: creandoNueva || !politicaEditId || Boolean(creandoPorCambioCodigo),
    tiposActivos: vigentes(catalogoTiposBD),
    efectosActivos: vigentes(catalogoEfectosBD),
    referenciasActivas: vigentes(catalogoReferenciasBD),
    abrirCatalogoBypass,
    cambiarApertura,
    gruposMotorEvento,
    alPulsarTeclaEvento,
    /** Acciones elegidas con su etiqueta; si ya no están en el catálogo se muestra el identificador. */
    accionesElegidas: accionIds.map((id) => ({ id, label: accionesCatalogo.find((a) => a.id === id)?.label || id })),
    mensajeSinAcciones: accionesCatalogo.length === 0
      ? 'No hay acciones activas en el catálogo. Créalas en parametrización de permisos.'
      : rutaSeleccionada
        ? 'Esta ruta no tiene acciones parametrizadas o no coinciden con el filtro.'
        : 'Sin coincidencias con el filtro.',
    resultadoDecision: decision ? presentarDecisionPolitica(decision) : null,
  };
}
