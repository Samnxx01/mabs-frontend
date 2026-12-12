import { useState, type FormEvent } from 'react';
import { resolveNodeTypeId, normalizeNodeTypeCode } from './gestionRutasResolvers';
import { toast } from 'react-toastify';
import { getPerfilesCorporativosParaCodigo, getTiposNodoCodigos, getCatalogoCodigos, createCatalogoCodigo, createTipoNodoRuta, updateTipoNodoRuta, deleteTipoNodoRuta, deleteCatalogoCodigo, type TipoNodoRuta, type PerfilCorporativoItem, type CatalogoCodigoItem, type CodigoNodoItem } from '@/app/services/routesService';
import { NodeTypeFormState, NodeTypeCodeOption } from './gestionRutasTipos';

/** Dependencias que el hook principal de Gestión de Rutas le entrega a la parametrización de tipos de nodo. */
interface TiposNodoDeps {
  /** Recarga el catálogo de tipos de nodo (se evalúa al invocarse, no al montar). */
  loadNodeTypes: () => Promise<void>;
  /** Recarga las opciones de código de subformulario. */
  loadSubFormCodeOptions: () => Promise<void>;
  /** Siguiente orden libre de tipo de nodo. */
  getNextNodeTypeOrder: () => number;
  /** true si el código escrito ya existe en otro tipo de nodo. */
  getNodeTypeCodeExists: () => boolean;
}

/**
 * Estado y acciones de la parametrización de tipos de nodo de Gestión de Rutas: formulario de tipo,
 * modal del código (catálogo y perfiles corporativos), borrado de tipos y de códigos del catálogo.
 * Los valores calculados por el hook principal llegan como funciones para no depender del orden de declaración.
 */
export function useGestionRutasTiposNodo({ loadNodeTypes, loadSubFormCodeOptions, getNextNodeTypeOrder, getNodeTypeCodeExists }: TiposNodoDeps) {
  const [isNodeTypeModalOpen, setIsNodeTypeModalOpen] = useState<boolean>(false);
  const [isNodeTypeCodeModalOpen, setIsNodeTypeCodeModalOpen] = useState<boolean>(false);
  const [nodeTypeSubmitting, setNodeTypeSubmitting] = useState<boolean>(false);
  const [savingNodeTypeCode, setSavingNodeTypeCode] = useState<boolean>(false);
  const [nodeTypeToDelete, setNodeTypeToDelete] = useState<string>('');
  const [catalogoCodigoToDelete, setCatalogoCodigoToDelete] = useState<string>('');
  const [deletingCatalogoCodigo, setDeletingCatalogoCodigo] = useState<boolean>(false);
  const [nodeTypeForm, setNodeTypeForm] = useState<NodeTypeFormState>({
    codigoCatalogoId: '',
    codigo: '',
    nombre: '',
    descripcion: '',
  });
  const [nodeTypeCodeTouched, setNodeTypeCodeTouched] = useState<boolean>(false);
  const [nodeTypeCodeDraft, setNodeTypeCodeDraft] = useState<string>('');
  const [savedNodeTypeCode, setSavedNodeTypeCode] = useState<NodeTypeCodeOption | null>(null);
  const [editingNodeTypeId, setEditingNodeTypeId] = useState<string | null>(null);
  const [editingNodeTypeOrder, setEditingNodeTypeOrder] = useState<number>(0);
  const [perfilesCorporativos, setPerfilesCorporativos] = useState<PerfilCorporativoItem[]>([]);
  const [loadingPerfilesCorporativos, setLoadingPerfilesCorporativos] = useState<boolean>(false);
  const [selectedPerfilCorporativoId, setSelectedPerfilCorporativoId] = useState<string>('');
  const [catalogoCodigoOptions, setCatalogoCodigoOptions] = useState<NodeTypeCodeOption[]>([]);
  const [loadingCatalogoCodigo, setLoadingCatalogoCodigo] = useState<boolean>(false);

  const resetNodeTypeForm = (): void => {
    setNodeTypeForm({ codigoCatalogoId: '', codigo: '', nombre: '', descripcion: '' });
    setNodeTypeCodeTouched(false);
    setNodeTypeCodeDraft('');
    setEditingNodeTypeId(null);
    setEditingNodeTypeOrder(0);
  };

  const startEditNodeType = (item: TipoNodoRuta): void => {
    setEditingNodeTypeId(resolveNodeTypeId(item));
    setEditingNodeTypeOrder(Number(item.order ?? 0));
    setNodeTypeForm({
      codigoCatalogoId: item.codigoCatalogoId || '',
      codigo: item.codigo || '',
      nombre: item.nombre || '',
      descripcion: item.descripcion || '',
    });
    setNodeTypeCodeTouched(true);
  };

  const handleCreateNodeType = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    const codigoNormalizado = normalizeNodeTypeCode(nodeTypeForm.codigo || nodeTypeForm.nombre);

    if (!codigoNormalizado || !nodeTypeForm.nombre.trim()) {
      toast.error('Codigo y nombre son obligatorios');
      return;
    }

    try {
      setNodeTypeSubmitting(true);

      if (editingNodeTypeId) {
        await updateTipoNodoRuta(editingNodeTypeId, {
          codigo: codigoNormalizado,
          codigoCatalogoId: nodeTypeForm.codigoCatalogoId || null,
          nombre: nodeTypeForm.nombre.trim(),
          descripcion: nodeTypeForm.descripcion.trim(),
          order: editingNodeTypeOrder,
        });
        toast.success('Tipo de nodo actualizado correctamente');
        resetNodeTypeForm();
      } else {
        if (getNodeTypeCodeExists()) {
          toast.error('Ya existe un tipo de nodo con ese codigo');
          return;
        }
        await createTipoNodoRuta({
          codigo: codigoNormalizado,
          codigoCatalogoId: nodeTypeCodeTouched ? nodeTypeForm.codigoCatalogoId || undefined : undefined,
          nombre: nodeTypeForm.nombre.trim(),
          descripcion: nodeTypeForm.descripcion.trim(),
          order: getNextNodeTypeOrder(),
          estado: true,
        });
        toast.success('Creacion exitosa de jerarquia');
        resetNodeTypeForm();
      }

      await loadNodeTypes();
      await loadSubFormCodeOptions();
    } catch (error: unknown) {
      console.error('Error saving node type:', error);
      toast.error((error as Error)?.message || 'Error al guardar tipo de nodo');
    } finally {
      setNodeTypeSubmitting(false);
    }
  };

  const handleDeactivateNodeType = (id: string): void => {
    setNodeTypeToDelete(id);
  };

  const confirmDeleteNodeType = async (): Promise<void> => {
    const id = nodeTypeToDelete;
    setNodeTypeToDelete('');
    try {
      const res = await deleteTipoNodoRuta(id);
      const msg = (res as { accion?: string } | null | undefined)?.accion === 'eliminado'
        ? 'Tipo de nodo eliminado correctamente.'
        : 'Tipo de nodo desactivado correctamente.';
      toast.success(msg);
      await loadNodeTypes();
      await loadSubFormCodeOptions();
    } catch (error: unknown) {
      console.error('Error gestionando tipo de nodo:', error);
      toast.error((error as Error)?.message || 'Error al gestionar tipo de nodo');
    }
  };

  const confirmDeleteCatalogoCodigo = async (): Promise<void> => {
    const id = catalogoCodigoToDelete;
    setCatalogoCodigoToDelete('');
    setDeletingCatalogoCodigo(true);
    try {
      const res = await deleteCatalogoCodigo(id);
      const msg = res?.accion === 'eliminado'
        ? 'Codigo eliminado del catalogo.'
        : 'Codigo desactivado del catalogo.';
      toast.success(msg);
      setNodeTypeForm((prev) => ({ ...prev, codigoCatalogoId: '', codigo: '' }));
      setNodeTypeCodeTouched(false);
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'Error al gestionar codigo del catalogo');
    } finally {
      setDeletingCatalogoCodigo(false);
    }
  };

  const openNodeTypeCodeModal = (): void => {
    setNodeTypeCodeDraft(nodeTypeForm.codigo || normalizeNodeTypeCode(nodeTypeForm.nombre));
    setSavedNodeTypeCode(
      nodeTypeForm.codigoCatalogoId && nodeTypeForm.codigo
        ? { iud: nodeTypeForm.codigoCatalogoId, codigo: nodeTypeForm.codigo, source: 'catalogo' }
        : null
    );
    setSelectedPerfilCorporativoId('');
    setCatalogoCodigoOptions([]);
    setIsNodeTypeCodeModalOpen(true);

    // Cargar perfiles y catálogo de codigos del padre
    setLoadingPerfilesCorporativos(true);
    setLoadingCatalogoCodigo(true);
    const currentSaved = nodeTypeForm.codigoCatalogoId && nodeTypeForm.codigo
      ? { iud: nodeTypeForm.codigoCatalogoId, codigo: nodeTypeForm.codigo, source: 'catalogo' as const }
      : null;

    Promise.all([
      getPerfilesCorporativosParaCodigo().catch(() => ({ data: [] as PerfilCorporativoItem[] })),
      getCatalogoCodigos().catch((err: unknown) => {
        toast.error((err as Error)?.message || 'Error al cargar codigos del catalogo');
        return { data: [] as CatalogoCodigoItem[] };
      }),
      getTiposNodoCodigos().catch(() => ({ data: [] as CodigoNodoItem[] })),
    ]).then(([perfilesRes, catalogoRes, codigosRes]) => {
      setPerfilesCorporativos(perfilesRes?.data ?? []);
      const catalogo = (catalogoRes?.data ?? []).map((item) => ({
        iud: item.iud,
        codigo: item.codigo,
        source: 'catalogo' as const,
        tenantCorporativoId: null,
        perfilCorporativoId: null,
      }));
      const codigosCorporativos = (codigosRes?.data ?? []).map((item) => ({
        iud: item.iud,
        codigo: item.codigo,
        source: 'codigoNodo' as const,
        tenantCorporativoId: item.tenantCorporativoId || null,
        perfilCorporativoId: item.perfilCorporativoId || null,
      }));
      const catalogoUnificado = [...catalogo, ...codigosCorporativos];
      setCatalogoCodigoOptions(catalogoUnificado);
      const savedSigueDisponible = currentSaved
        ? catalogoUnificado.some((item) => item.iud === currentSaved.iud && item.source === currentSaved.source)
        : false;
      if (currentSaved && !savedSigueDisponible) {
        setSavedNodeTypeCode(null);
        setNodeTypeCodeDraft('');
      }
      if (!currentSaved && catalogoUnificado.length > 0) {
        setSavedNodeTypeCode(catalogoUnificado[0]);
        setNodeTypeCodeDraft(catalogoUnificado[0].codigo);
      }
    }).finally(() => {
      setLoadingPerfilesCorporativos(false);
      setLoadingCatalogoCodigo(false);
    });
  };

  const saveNodeTypeCode = async (): Promise<void> => {
    const codigo = normalizeNodeTypeCode(nodeTypeCodeDraft);
    if (!codigo) {
      toast.error('El codigo es obligatorio');
      return;
    }

    try {
      setSavingNodeTypeCode(true);
      const response = await createCatalogoCodigo({
        codigo,
        tipoNodoRutaId: editingNodeTypeId || undefined,
      });
      const nuevo: CatalogoCodigoItem = response.data;
      // Sin `source` el código recién creado no se trataba como del catálogo (se aplicaba sin su id).
      setSavedNodeTypeCode({ iud: nuevo.iud, codigo: nuevo.codigo, source: 'catalogo' });
      setNodeTypeCodeDraft(nuevo.codigo);
      setCatalogoCodigoOptions((prev) => {
        const existe = prev.find((c) => c.iud === nuevo.iud);
        const opcion: NodeTypeCodeOption = { iud: nuevo.iud, codigo: nuevo.codigo, source: 'catalogo', tenantCorporativoId: null, perfilCorporativoId: null };
        return existe ? prev : [...prev, opcion].sort((a, b) => a.codigo.localeCompare(b.codigo, 'es'));
      });
      toast.success(response.created ? 'Codigo creado en el catalogo' : 'Codigo reutilizado del catalogo');
    } catch (error: unknown) {
      console.error('Error saving node type code:', error);
      toast.error((error as Error)?.message || 'Error parametrizando codigo');
    } finally {
      setSavingNodeTypeCode(false);
    }
  };

  const applyNodeTypeCode = (): void => {
    const codigo = normalizeNodeTypeCode(nodeTypeCodeDraft);
    if (!codigo) {
      toast.error('El codigo es obligatorio');
      return;
    }

    if (!savedNodeTypeCode || savedNodeTypeCode.codigo !== codigo) {
      toast.error('Guarda primero el codigo antes de aplicarlo');
      return;
    }

    setNodeTypeCodeTouched(true);
    setNodeTypeForm((prev) => ({
      ...prev,
      codigo: savedNodeTypeCode.codigo,
      codigoCatalogoId: savedNodeTypeCode.source === 'catalogo' ? savedNodeTypeCode.iud : '',
    }));
    setIsNodeTypeCodeModalOpen(false);
    toast.success('Codigo aplicado al formulario padre');
  };

  return {
    isNodeTypeModalOpen,
    setIsNodeTypeModalOpen,
    isNodeTypeCodeModalOpen,
    setIsNodeTypeCodeModalOpen,
    nodeTypeSubmitting,
    savingNodeTypeCode,
    nodeTypeToDelete,
    setNodeTypeToDelete,
    catalogoCodigoToDelete,
    setCatalogoCodigoToDelete,
    deletingCatalogoCodigo,
    nodeTypeForm,
    setNodeTypeForm,
    nodeTypeCodeTouched,
    nodeTypeCodeDraft,
    setNodeTypeCodeDraft,
    savedNodeTypeCode,
    setSavedNodeTypeCode,
    editingNodeTypeId,
    editingNodeTypeOrder,
    setEditingNodeTypeOrder,
    perfilesCorporativos,
    loadingPerfilesCorporativos,
    selectedPerfilCorporativoId,
    setSelectedPerfilCorporativoId,
    catalogoCodigoOptions,
    loadingCatalogoCodigo,
    resetNodeTypeForm,
    startEditNodeType,
    handleCreateNodeType,
    handleDeactivateNodeType,
    confirmDeleteNodeType,
    confirmDeleteCatalogoCodigo,
    openNodeTypeCodeModal,
    saveNodeTypeCode,
    applyNodeTypeCode,
  };
}
