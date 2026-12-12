import { useCallback, useEffect, useMemo, useState } from 'react';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { getSeguridadListarPaisesDepartamentosCiudades } from '@/app/services/admin/inventarioProveedorModalService';
import inventarioService, { type InventarioTipoProveedor } from '@/app/services/inventarioService';
import reglasContablesService, { type CatalogoCodigo } from '@/app/services/reglasContablesService';
import { type InventarioProveedorDraft } from '@/app/types/inventarioProductosPresentacion';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { toast } from 'react-toastify';
import { GeoDepartamento, GeoPais, draftInicial, RESPONSABILIDADES_OFICIALES, RESPONSABILIDAD_COMODIN, TipoProveedorDraft, tipoProveedorInicial, getTipoProveedorId, getTipoIdDeProveedor, InventarioProveedorModalProps } from './inventarioProveedorModalTipos';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de InventarioProveedorModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioProveedorModal(props: InventarioProveedorModalProps) {
  const { open, onSubmit, proveedor = null } = props;

  const [draft, setDraft] = useState<InventarioProveedorDraft>(draftInicial);

  // Mientras se edita un proveedor existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('PROVEEDOR_COMPRA', normalizePublicIdForApi(resolveEntityPublicId(proveedor)), open && Boolean(proveedor));

  const [tiposProveedor, setTiposProveedor] = useState<InventarioTipoProveedor[]>([]);

  const [paises, setPaises] = useState<GeoPais[]>([]);

  const [departamentos, setDepartamentos] = useState<GeoDepartamento[]>([]);

  const [loadingCatalogos, setLoadingCatalogos] = useState<boolean>(false);

  const [tipoModalOpen, setTipoModalOpen] = useState<boolean>(false);

  const [tipoDraft, setTipoDraft] = useState<TipoProveedorDraft>(tipoProveedorInicial);

  const [savingTipo, setSavingTipo] = useState<boolean>(false);

  const [editingTipoId, setEditingTipoId] = useState<string | null>(null);

  const [tipoDeleteTarget, setTipoDeleteTarget] = useState<InventarioTipoProveedor | null>(null);

  const [tipoDeleteBusy, setTipoDeleteBusy] = useState<boolean>(false);

  const [responsabilidades, setResponsabilidades] = useState<CatalogoCodigo[]>([]);

  const [loadingResponsabilidades, setLoadingResponsabilidades] = useState<boolean>(false);

  const [seedingResponsabilidades, setSeedingResponsabilidades] = useState<boolean>(false);


  const cargarResponsabilidades = useCallback(async (): Promise<void> => {
    try {
      setLoadingResponsabilidades(true);
      const data = await reglasContablesService.listarCatalogoCodigos('DIAN_RESPONSABILIDADES');
      setResponsabilidades(
        RESPONSABILIDADES_OFICIALES
          .map((codigo) => data.find((item) => item.codigo.toUpperCase() === codigo))
          .filter((item): item is CatalogoCodigo => Boolean(item))
      );
    } catch (error) {
      console.error('Error cargando responsabilidades DIAN:', error);
      setResponsabilidades([]);
    } finally {
      setLoadingResponsabilidades(false);
    }
  }, []);


  const refreshTiposProveedor = useCallback(async (): Promise<void> => {
    try {
      const tipos = await inventarioService.listarTiposProveedor();
      setTiposProveedor(tipos);
    } catch (error) {
      console.error('Error cargando tipos de proveedor:', error);
      toast.error('No se pudo actualizar el catálogo de tipos.');
    }
  }, []);


  const ciudades = useMemo(() => {
    const dep = departamentos.find((item) => String(item.departamentoId) === String(draft.departamentoId));
    return dep?.ciudades || [];
  }, [departamentos, draft.departamentoId]);


  /**
   * El catalogo solo trae tipos activos. Si el proveedor tiene guardado uno que
   * luego se desactivo o borro, sin esta opcion el selector caeria al placeholder
   * y al guardar se enviaria vacio, borrando el dato sin que nadie lo pidiera.
   */
  const opcionesTipoProveedor = useMemo<InventarioTipoProveedor[]>(() => {
    const guardadoId = draft.tipoProveedorId;
    if (!guardadoId || tiposProveedor.some((tipo) => getTipoProveedorId(tipo) === guardadoId)) {
      return tiposProveedor;
    }
    const ref = proveedor?.tipoProveedorId;
    const nombre = (typeof ref === 'object' && ref !== null ? ref.nombre : '')
      || proveedor?.tipoProveedorNombre
      || 'Tipo no disponible';
    return [
      ...tiposProveedor,
      { _id: guardadoId, codigo: '', nombre: `${nombre} (inactivo)`, estado: false },
    ];
  }, [draft.tipoProveedorId, proveedor, tiposProveedor]);


  const cargarCatalogos = async (): Promise<void> => {
    try {
      setLoadingCatalogos(true);
      const [tipos, geo] = await Promise.all([
        inventarioService.listarTiposProveedor(),
        getSeguridadListarPaisesDepartamentosCiudades(),
      ]);
      setTiposProveedor(tipos);
      setPaises(geo?.pais ? [geo.pais] : []);
      setDepartamentos((geo?.departamentos || []) as GeoDepartamento[]);
    } catch (error) {
      console.error('Error cargando catalogos de proveedor:', error);
    } finally {
      setLoadingCatalogos(false);
    }
  };


  // Al abrir (o cambiar de proveedor): carga el borrador durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([cargarResponsabilidades, open, proveedor], () => {
    if (!open) return;
    setDraft(proveedor ? {
      nombre: proveedor.nombre || '', nit: proveedor.nit || '', correo: proveedor.correo || '',
      telefono: proveedor.telefono || '', direccion: proveedor.direccion || '',
      tipoProveedorId: getTipoIdDeProveedor(proveedor),
      paisId: proveedor.paisId || '1', departamentoId: proveedor.departamentoId || '', ciudadId: proveedor.ciudadId || '',
      aplicaIva: proveedor.aplicaIva === true, responsabilidadesFiscales: [],
    } : draftInicial);
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargarCatalogos();
    void cargarResponsabilidades();

    // Las responsabilidades viven en su propia coleccion, no en el documento del
    // proveedor: se piden aparte para que al editar lleguen marcadas las que ya
    // tiene guardadas.
    const proveedorId = String(proveedor?._id || (proveedor as { iud?: string } | null)?.iud || '');
    if (!proveedorId) return;

    let vigente = true;
    void inventarioService
      .listarResponsabilidadesProveedor(proveedorId)
      .then((asignadas) => {
        if (!vigente) return;
        setDraft((prev) => ({
          ...prev,
          responsabilidadesFiscales: asignadas.map((item) => item.responsabilidadCodigo),
        }));
      })
      .catch((error) => {
        console.error('Error cargando responsabilidades del proveedor:', error);
      });

    return () => {
      vigente = false;
    };
  }, [cargarResponsabilidades, open, proveedor]);


  // Al cerrar el modal de tipos: reinicia su edición durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([tipoModalOpen], () => {
    if (!tipoModalOpen) {
      setEditingTipoId(null);
      setTipoDraft(tipoProveedorInicial);
      setTipoDeleteTarget(null);
    }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!tipoModalOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
    void refreshTiposProveedor();
  }, [tipoModalOpen, refreshTiposProveedor]);


  const update = (field: keyof InventarioProveedorDraft, value: string): void => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };


  const handleSubmit = async (): Promise<void> => {
    await onSubmit(draft);
  };


  const toggleResponsabilidad = (codigo: string): void => {
    setDraft((prev) => {
      const seleccion = prev.responsabilidadesFiscales;
      if (seleccion.includes(codigo)) {
        return { ...prev, responsabilidadesFiscales: seleccion.filter((item) => item !== codigo) };
      }
      return {
        ...prev,
        responsabilidadesFiscales: codigo === RESPONSABILIDAD_COMODIN
          ? [RESPONSABILIDAD_COMODIN]
          : [...seleccion.filter((item) => item !== RESPONSABILIDAD_COMODIN), codigo],
      };
    });
  };


  const crearCatalogoResponsabilidades = async (): Promise<void> => {
    try {
      setSeedingResponsabilidades(true);
      const { msg } = await reglasContablesService.sembrarCatalogoCodigosOficiales();
      toast.success(msg || 'Catálogo oficial DIAN creado.');
      await cargarResponsabilidades();
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo crear el catálogo DIAN.');
    } finally {
      setSeedingResponsabilidades(false);
    }
  };


  const iniciarEdicionTipo = (tipo: InventarioTipoProveedor): void => {
    setEditingTipoId(getTipoProveedorId(tipo));
    setTipoDraft({
      codigo: tipo.codigo,
      nombre: tipo.nombre,
      descripcion: tipo.descripcion || '',
    });
  };


  const cancelarEdicionTipo = (): void => {
    setEditingTipoId(null);
    setTipoDraft(tipoProveedorInicial);
  };


  const guardarTipoProveedor = async (): Promise<void> => {
    const nombre = tipoDraft.nombre.trim();
    if (!nombre) {
      toast.error('El nombre del tipo es obligatorio.');
      return;
    }
    if (editingTipoId) {
      const codigo = tipoDraft.codigo.trim();
      if (!codigo) {
        toast.error('El código es obligatorio al editar un tipo.');
        return;
      }
    }

    try {
      setSavingTipo(true);
      if (editingTipoId) {
        const updated = await inventarioService.actualizarTipoProveedor(editingTipoId, {
          codigo: tipoDraft.codigo.trim(),
          nombre,
          descripcion: tipoDraft.descripcion.trim(),
        });
        setTiposProveedor((prev) =>
          [...prev.filter((t) => getTipoProveedorId(t) !== editingTipoId), updated].sort((a, b) =>
            a.nombre.localeCompare(b.nombre, 'es')
          )
        );
        if (draft.tipoProveedorId === editingTipoId) {
          setDraft((prev) => ({ ...prev, tipoProveedorId: getTipoProveedorId(updated) }));
        }
        cancelarEdicionTipo();
        toast.success('Tipo de proveedor actualizado.');
      } else {
        const created = await inventarioService.crearTipoProveedor({
          codigo: tipoDraft.codigo.trim() || undefined,
          nombre,
          descripcion: tipoDraft.descripcion.trim(),
        });
        setTiposProveedor((prev) => [...prev, created].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
        setDraft((prev) => ({ ...prev, tipoProveedorId: getTipoProveedorId(created) }));
        setTipoDraft(tipoProveedorInicial);
        toast.success('Tipo de proveedor creado.');
      }
    } catch (error) {
      console.error('Error guardando tipo de proveedor:', error);
      toast.error(
        error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar el tipo de proveedor.'
      );
    } finally {
      setSavingTipo(false);
    }
  };


  const confirmarEliminarTipo = async (): Promise<void> => {
    if (!tipoDeleteTarget) return;
    const id = getTipoProveedorId(tipoDeleteTarget);
    try {
      setTipoDeleteBusy(true);
      await inventarioService.eliminarTipoProveedor(id);
      setTiposProveedor((prev) => prev.filter((t) => getTipoProveedorId(t) !== id));
      if (draft.tipoProveedorId === id) {
        setDraft((prev) => ({ ...prev, tipoProveedorId: '' }));
      }
      if (editingTipoId === id) cancelarEdicionTipo();
      setTipoDeleteTarget(null);
      toast.success('Tipo de proveedor eliminado.');
    } catch (error) {
      console.error('Error eliminando tipo:', error);
      toast.error(
        error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar el tipo de proveedor.'
      );
    } finally {
      setTipoDeleteBusy(false);
    }
  };

  return {
    bloqueo,
    ciudades,
    opcionesTipoProveedor,
    update,
    handleSubmit,
    toggleResponsabilidad,
    crearCatalogoResponsabilidades,
    iniciarEdicionTipo,
    cancelarEdicionTipo,
    guardarTipoProveedor,
    confirmarEliminarTipo,
    draft,
    setDraft,
    tiposProveedor,
    paises,
    departamentos,
    loadingCatalogos,
    tipoModalOpen,
    setTipoModalOpen,
    tipoDraft,
    setTipoDraft,
    savingTipo,
    editingTipoId,
    tipoDeleteTarget,
    setTipoDeleteTarget,
    tipoDeleteBusy,
    responsabilidades,
    loadingResponsabilidades,
    seedingResponsabilidades,
  };
}
