import { useState } from 'react';
import { toast } from 'react-toastify';
import { eliminarPoliticaRuntimeCatalogoItem, guardarPoliticaRuntimeCatalogoItem, type GuardarCatalogoItemPayload, type PoliticaRuntimeCatalogoCategoria, type PoliticaRuntimeCatalogoItem, type PoliticaRuntimeComportamientoCatalogoItem, type PoliticaRuntimeOpciones, type PoliticaRuntimeBypassAlcanceOpcion } from '@/app/services/politicasRuntimeService';
import { actualizarPoliticaBypassPipeline, eliminarPoliticaBypassMotorEvento, eliminarPoliticaBypassPipeline, guardarPoliticaBypassPipeline, guardarPoliticaBypassMotorEvento, type PoliticaBypassPipelineItem, type PoliticaBypassPipeline } from '@/app/services/politicaBypassService';
import { guardarCatalogoMotorEventoSg, actualizarCatalogoMotorEventoSg, eliminarCatalogoMotorEventoSg, type CatalogoMotorEventoSgItem, type GuardarMotorEventoSgPayload } from '@/app/services/catalogoSegmentadoService';
import { MotorEventoDraft, PipelineDraft, inferirMotorSemanticaComportamiento, resolverMotorSemanticaComportamientoUi, CatalogoItemDraft, draftVacio, siguienteOrdenCatalogo, tabDeCategoria } from '../politicasRuntimePanelTipos';

type Opciones = {
  opcionesRuntime: PoliticaRuntimeOpciones | null;
  catalogoTiposBD: PoliticaRuntimeCatalogoItem[];
  catalogoEfectosBD: PoliticaRuntimeCatalogoItem[];
  catalogoReferenciasBD: PoliticaRuntimeCatalogoItem[];
  catalogoComportamientosBD: PoliticaRuntimeComportamientoCatalogoItem[];
  catalogoSemanticasBD: PoliticaRuntimeCatalogoItem[];
  pipelineOpciones: Array<{ nombre: string }>;
  normalizarPipelineMotorEvento: (value?: string | null) => PoliticaBypassPipeline;
  recargarOpcionesCatalogo: () => Promise<void>;
  cargarCatalogoPipeline: () => Promise<void>;
  cargarMotorEventosSg: () => Promise<void>;
};

/**
 * Mantenimiento de los catálogos de políticas runtime: tipos, efectos, referencias y comportamientos,
 * motores de evento (bypass y Sg) y pipelines, con el borrador y el diálogo de cada uno.
 */
export function useCatalogosPoliticasRuntime({
  opcionesRuntime, catalogoTiposBD, catalogoEfectosBD, catalogoReferenciasBD, catalogoComportamientosBD, catalogoSemanticasBD,
  pipelineOpciones, normalizarPipelineMotorEvento, recargarOpcionesCatalogo, cargarCatalogoPipeline, cargarMotorEventosSg,
}: Opciones) {
  const [catalogoTipoEfectoOpen, setCatalogoTipoEfectoOpen] = useState(false);

  const [catalogoTipoEfectoTab, setCatalogoTipoEfectoTab] = useState<
    'CODIGO' | 'TIPOS' | 'EFECTOS' | 'REFERENCIA' | 'COMPORTAMIENTO' | 'MOTOR_EVENTO' | 'PIPELINES' | 'SEMANTICA_MOTOR'

  >('TIPOS');
  const [motorEventoSgDraft, setMotorEventoSgDraft] = useState<(GuardarMotorEventoSgPayload & { esNuevo: boolean }) | null>(null);
  const [itemDraft, setItemDraft] = useState<CatalogoItemDraft | null>(null);

  const [motorEventoDraft, setMotorEventoDraft] = useState<MotorEventoDraft | null>(null);

  const [pipelineDraft, setPipelineDraft] = useState<PipelineDraft | null>(null);

  const [guardandoItem, setGuardandoItem] = useState(false);

  const abrirCatalogoTipoEfecto = (
    tab: 'TIPOS' | 'EFECTOS' | 'REFERENCIA' | 'COMPORTAMIENTO' | 'MOTOR_EVENTO' = 'TIPOS',
  ): void => {
    setMotorEventoDraft(null);
    setCatalogoTipoEfectoTab(tab);
    setCatalogoTipoEfectoOpen(true);
  };

  const iniciarNuevoItem = (categoria: PoliticaRuntimeCatalogoCategoria, valorInicial = '') => {
    setItemDraft({
      ...draftVacio(categoria),
      valor: valorInicial.trim().toUpperCase(),
      ...(categoria !== 'COMPORTAMIENTO' && categoria !== 'SEMANTICA_MOTOR' ? {
        orden: siguienteOrdenCatalogo(
          categoria,
          catalogoTiposBD,
          catalogoEfectosBD,
          catalogoReferenciasBD,
          catalogoComportamientosBD,
        ),
      } : {}),
      activo: true,
    });
    setCatalogoTipoEfectoTab(tabDeCategoria(categoria));
    setCatalogoTipoEfectoOpen(true);
  };

  const editarItem = (
    categoria: PoliticaRuntimeCatalogoCategoria,
    item: PoliticaRuntimeCatalogoItem | PoliticaRuntimeComportamientoCatalogoItem,
  ) => {
    const compItem = categoria === 'COMPORTAMIENTO'
      ? (item as PoliticaRuntimeComportamientoCatalogoItem)
      : null;
    const motorResuelto = compItem ? resolverMotorSemanticaComportamientoUi(compItem) : null;
    setItemDraft({
      categoria,
      valor: 'nombre' in item ? item.nombre : item.valor,
      label: 'etiqueta' in item ? item.etiqueta : (item.label || ''),
      descripcion: 'descripcion' in item ? (item.descripcion || '') : '',
      pagoMembresiaOpcional: 'pagoMembresiaOpcional' in item && item.pagoMembresiaOpcional === true,
      ...('comportamiento' in item && item.comportamiento ? { comportamiento: item.comportamiento } : {}),
      ...(motorResuelto ? { motorSemantica: motorResuelto } : {}),
      ...('orden' in item && item.orden != null ? { orden: item.orden } : {}),
      ...(item.activo != null ? { activo: item.activo } : {}),
      esNuevo: false,
    });
    setCatalogoTipoEfectoTab(tabDeCategoria(categoria));
    setCatalogoTipoEfectoOpen(true);
  };

  const metaCatalogoTab = (): {
    categoria: PoliticaRuntimeCatalogoCategoria;
    items: PoliticaRuntimeCatalogoItem[] | PoliticaRuntimeComportamientoCatalogoItem[];
    label: string;
  } | null => {
    if (catalogoTipoEfectoTab === 'CODIGO') {
      return { categoria: 'CODIGO', items: opcionesRuntime?.catalogoCodigos ?? [], label: 'c?digo' };
    }
    if (catalogoTipoEfectoTab === 'TIPOS') {
      return { categoria: 'TIPO', items: catalogoTiposBD, label: 'tipo' };
    }
    if (catalogoTipoEfectoTab === 'EFECTOS') {
      return { categoria: 'EFECTO', items: catalogoEfectosBD, label: 'efecto' };
    }
    if (catalogoTipoEfectoTab === 'REFERENCIA') {
      return { categoria: 'REFERENCIA', items: catalogoReferenciasBD, label: 'referencia' };
    }
    if (catalogoTipoEfectoTab === 'COMPORTAMIENTO') {
      return { categoria: 'COMPORTAMIENTO', items: catalogoComportamientosBD, label: 'comportamiento' };
    }
    if (catalogoTipoEfectoTab === 'SEMANTICA_MOTOR') {
      return { categoria: 'SEMANTICA_MOTOR', items: catalogoSemanticasBD, label: 'semántica' };
    }
    return null;
  };

  const guardarItem = async () => {
    if (!itemDraft) return;
    const nombreNormalizado = itemDraft.valor.trim().toUpperCase();
    if (!nombreNormalizado) {
      toast.error(itemDraft.categoria === 'COMPORTAMIENTO' ? 'El nombre es obligatorio' : 'El valor es obligatorio');
      return;
    }
    setGuardandoItem(true);
    try {
      if (itemDraft.categoria === 'COMPORTAMIENTO') {
        const etiqueta = itemDraft.label.trim();
        if (!etiqueta) {
          toast.error('La etiqueta es obligatoria');
          return;
        }
        const motorInferido =
          itemDraft.motorSemantica?.trim().toUpperCase()
          || inferirMotorSemanticaComportamiento(nombreNormalizado, etiqueta)
          || '';
        await guardarPoliticaRuntimeCatalogoItem({
          categoria: 'COMPORTAMIENTO',
          nombre: nombreNormalizado,
          etiqueta,
          ...(motorInferido ? { motorSemantica: motorInferido } : {}),
        });
        toast.success(itemDraft.esNuevo ? 'Comportamiento guardado' : 'Comportamiento actualizado');
        setItemDraft(null);
        await recargarOpcionesCatalogo();
        return;
      }

      const payload: GuardarCatalogoItemPayload = {
        categoria: itemDraft.categoria,
        valor: nombreNormalizado,
      };
      if (itemDraft.categoria === 'CODIGO') payload.pagoMembresiaOpcional = itemDraft.pagoMembresiaOpcional === true;
      if (itemDraft.label.trim()) payload.label = itemDraft.label.trim();
      if (itemDraft.descripcion.trim()) payload.descripcion = itemDraft.descripcion.trim();
      if (itemDraft.esNuevo) {
        if (itemDraft.orden != null && !Number.isNaN(itemDraft.orden) && itemDraft.orden > 0) {
          payload.orden = itemDraft.orden;
        }
      } else if (itemDraft.orden != null && !Number.isNaN(itemDraft.orden)) {
        payload.orden = itemDraft.orden;
      }
      if (itemDraft.activo != null) payload.activo = itemDraft.activo;
      if (itemDraft.categoria === 'EFECTO') {
        if (!itemDraft.comportamiento) {
          toast.error('Selecciona el comportamiento del efecto');
          return;
        }
        payload.comportamiento = itemDraft.comportamiento;
      }
      await guardarPoliticaRuntimeCatalogoItem(payload);
      toast.success(itemDraft.esNuevo ? 'Ítem de catálogo guardado' : 'Ítem de catálogo actualizado');
      setItemDraft(null);
      await recargarOpcionesCatalogo();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el registro');
    } finally {
      setGuardandoItem(false);
    }
  };

  const eliminarItem = async (categoria: PoliticaRuntimeCatalogoCategoria, valor: string) => {
    setGuardandoItem(true);
    try {
      await eliminarPoliticaRuntimeCatalogoItem(categoria, valor);
      toast.success('Registro eliminado');
      await recargarOpcionesCatalogo();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar el registro');
    } finally {
      setGuardandoItem(false);
    }
  };

  const iniciarNuevoMotorEvento = () => {
    setMotorEventoDraft({
      nombre: '',
      etiqueta: '',
      pipeline: pipelineOpciones[0]?.nombre || '',
      esNuevo: true,
    });
    setItemDraft(null);
    setCatalogoTipoEfectoTab('MOTOR_EVENTO');
    setCatalogoTipoEfectoOpen(true);
  };

  const editarMotorEvento = (item: PoliticaRuntimeBypassAlcanceOpcion) => {
    setMotorEventoDraft({
      nombre: item.nombre || item.alcance,
      etiqueta: item.etiqueta || item.label,
      pipeline: normalizarPipelineMotorEvento(item.pipeline),
      esNuevo: false,
    });
    setItemDraft(null);
    setCatalogoTipoEfectoTab('MOTOR_EVENTO');
    setCatalogoTipoEfectoOpen(true);
  };

  const iniciarNuevoPipeline = () => {
    setPipelineDraft({ nombre: '', label: '', referencia: '', descripcion: '', esNuevo: true });
  };

  const iniciarEditarPipeline = (item: PoliticaBypassPipelineItem) => {
    setPipelineDraft({
      nombre: item.nombre,
      label: item.label,
      referencia: item.referencia || '',
      descripcion: item.descripcion || '',
      esNuevo: false,
    });
  };

  const eliminarPipelineItem = async (nombre: string) => {
    setGuardandoItem(true);
    try {
      await eliminarPoliticaBypassPipeline(nombre);
      toast.success('Pipeline eliminado');
      await Promise.all([recargarOpcionesCatalogo(), cargarCatalogoPipeline()]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar el pipeline');
    } finally {
      setGuardandoItem(false);
    }
  };

  const seleccionarReferenciaPipeline = (referenciaValor: string) => {
    if (!pipelineDraft) return;
    const valor = referenciaValor.trim().toUpperCase();
    const item = catalogoReferenciasBD.find((ref) => ref.valor === valor);
    setPipelineDraft({
      ...pipelineDraft,
      referencia: valor,
      label: item?.label || valor,
      descripcion: pipelineDraft.descripcion || item?.descripcion || '',
    });
  };

  const guardarPipelineItem = async () => {
    if (!pipelineDraft) return;
    const nombre = pipelineDraft.nombre.trim().toUpperCase();
    const label = pipelineDraft.label.trim();
    if (!nombre) { toast.error('El nombre del pipeline es obligatorio'); return; }
    if (!label) { toast.error('La etiqueta del pipeline es obligatoria'); return; }
    setGuardandoItem(true);
    try {
      const payload = {
        nombre,
        label,
        referencia: pipelineDraft.referencia.trim().toUpperCase() || undefined,
        descripcion: pipelineDraft.descripcion.trim() || undefined,
      };
      const pipeline = pipelineDraft.esNuevo
        ? await guardarPoliticaBypassPipeline(payload)
        : await actualizarPoliticaBypassPipeline(nombre, payload);
      toast.success(pipelineDraft.esNuevo ? 'Pipeline creado' : 'Pipeline actualizado');
      setPipelineDraft(null);
      if (pipelineDraft.esNuevo) {
        setMotorEventoDraft((draft) => draft ? { ...draft, pipeline: pipeline.nombre } : draft);
      }
      await Promise.all([recargarOpcionesCatalogo(), cargarCatalogoPipeline()]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el pipeline');
    } finally {
      setGuardandoItem(false);
    }
  };

  const guardarMotorEventoItem = async () => {
    if (!motorEventoDraft) return;
    const nombre = motorEventoDraft.nombre.trim().toUpperCase();
    const etiqueta = motorEventoDraft.etiqueta.trim();
    if (!nombre) {
      toast.error('El nombre es obligatorio');
      return;
    }
    if (!etiqueta) {
      toast.error('La etiqueta es obligatoria');
      return;
    }
    setGuardandoItem(true);
    try {
      await guardarPoliticaBypassMotorEvento({
        nombre,
        etiqueta,
        pipeline: motorEventoDraft.pipeline,
      });
      toast.success(motorEventoDraft.esNuevo ? 'Motor evento guardado' : 'Motor evento actualizado');
      setMotorEventoDraft(null);
      await recargarOpcionesCatalogo();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el motor evento');
    } finally {
      setGuardandoItem(false);
    }
  };

  const eliminarMotorEventoItem = async (nombre: string) => {
    setGuardandoItem(true);
    try {
      await eliminarPoliticaBypassMotorEvento(nombre);
      toast.success('Motor evento eliminado');
      await recargarOpcionesCatalogo();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar el motor evento');
    } finally {
      setGuardandoItem(false);
    }
  };

  // ─── CRUD Motor Eventos Sg (colección catalogomotoreventos) ────────────────
  const iniciarNuevoMotorEventoSg = () => {
    setMotorEventoSgDraft({ codigo: '', label: '', descripcion: '', pipeline: '', semantica: 'NEUTRO', activo: true, esNuevo: true });
    setCatalogoTipoEfectoTab('PIPELINES');
    setCatalogoTipoEfectoOpen(true);
  };

  const editarMotorEventoSg = (item: CatalogoMotorEventoSgItem) => {
    setMotorEventoSgDraft({
      codigo: item.codigo,
      label: item.label,
      descripcion: item.descripcion,
      pipeline: item.pipeline ?? '',
      semantica: item.semantica ?? 'NEUTRO',
      activo: item.activo,
      esNuevo: false,
    });
  };

  const guardarMotorEventoSgItem = async () => {
    if (!motorEventoSgDraft) return;
    const codigo = motorEventoSgDraft.codigo.trim().toUpperCase();
    if (!codigo) { toast.error('El código es obligatorio'); return; }
    setGuardandoItem(true);
    try {
      if (motorEventoSgDraft.esNuevo) {
        await guardarCatalogoMotorEventoSg({ ...motorEventoSgDraft, codigo });
      } else {
        const { esNuevo: _, codigo: _c, ...rest } = motorEventoSgDraft;
        await actualizarCatalogoMotorEventoSg(codigo, rest);
      }
      toast.success(motorEventoSgDraft.esNuevo ? 'Motor evento guardado' : 'Motor evento actualizado');
      setMotorEventoSgDraft(null);
      await cargarMotorEventosSg();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el motor evento');
    } finally {
      setGuardandoItem(false);
    }
  };

  const eliminarMotorEventoSgItem = async (codigo: string) => {
    setGuardandoItem(true);
    try {
      await eliminarCatalogoMotorEventoSg(codigo);
      toast.success('Motor evento eliminado');
      await cargarMotorEventosSg();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar el motor evento');
    } finally {
      setGuardandoItem(false);
    }
  };

  const SEMANTICAS = ['PERMITE', 'BLOQUEA', 'BYPASS', 'NEUTRO', 'REQUIERE_TECHO'] as const;

  return {
    catalogoTipoEfectoOpen,
    setCatalogoTipoEfectoOpen,
    catalogoTipoEfectoTab,
    setCatalogoTipoEfectoTab,
    motorEventoSgDraft,
    setMotorEventoSgDraft,
    itemDraft,
    setItemDraft,
    motorEventoDraft,
    setMotorEventoDraft,
    pipelineDraft,
    setPipelineDraft,
    guardandoItem,
    abrirCatalogoTipoEfecto,
    iniciarNuevoItem,
    editarItem,
    metaCatalogoTab,
    guardarItem,
    eliminarItem,
    iniciarNuevoMotorEvento,
    editarMotorEvento,
    iniciarNuevoPipeline,
    iniciarEditarPipeline,
    eliminarPipelineItem,
    seleccionarReferenciaPipeline,
    guardarPipelineItem,
    guardarMotorEventoItem,
    eliminarMotorEventoItem,
    iniciarNuevoMotorEventoSg,
    editarMotorEventoSg,
    guardarMotorEventoSgItem,
    eliminarMotorEventoSgItem,
    SEMANTICAS,
  };
}
