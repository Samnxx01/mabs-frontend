import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useTiposReglaVenta } from '@/app/hooks/useTiposReglaVenta';
import reglasVentasService, { type ReglaVenta, type ReglaVentaPayload } from '@/app/services/reglasVentasService';
import { ReglasVentasModalProps } from './reglasVentasModalTipos';

/**
 * Estado, efectos y acciones de ReglasVentasModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useReglasVentasModal(props: ReglasVentasModalProps) {
  const { open, onChanged } = props;

  const [reglas, setReglas] = useState<ReglaVenta[]>([]);


  const [loading, setLoading] = useState(false);


  const [saving, setSaving] = useState(false);


  const [editingCodigo, setEditingCodigo] = useState<string | null>(null);


  const [form, setForm] = useState<ReglaVentaPayload | null>(null);


  const [tiposRefreshKey, setTiposRefreshKey] = useState(0);


  const [tipoModalOpen, setTipoModalOpen] = useState(false);

  const [catalogosModalOpen, setCatalogosModalOpen] = useState(false);




  const { tipos, loading: loadingTipos, labelPorCodigo, comportamientoPorCodigo } = useTiposReglaVenta({

    admin: true,

    refreshKey: tiposRefreshKey,

    enabled: open,

  });




  const tiposActivos = useMemo(

    () => tipos.filter((t) => t.estado !== false),

    [tipos],

  );




  const tiposEnSelect = useMemo(() => {

    const activos = tiposActivos;

    const tipoActual = form?.tipo;

    if (!tipoActual || activos.some((t) => t.codigo === tipoActual)) return activos;

    const legacy = tipos.find((t) => t.codigo === tipoActual);

    return legacy ? [legacy, ...activos] : activos;

  }, [tipos, tiposActivos, form?.tipo]);




  const emptyForm = useMemo((): ReglaVentaPayload => ({

    codigo: '',

    nombre: '',

    descripcion: '',

    tipo: tiposActivos[0]?.codigo ?? '',

    valor: 0,

    aplicaEnCarrito: true,

    orden: 0,

    estado: true,

  }), [tiposActivos]);




  const loadReglas = useCallback(async (): Promise<void> => {

    setLoading(true);

    try {

      const data = await reglasVentasService.listarAdmin();

      setReglas(data);

    } catch (error) {

      toast.error(error instanceof Error ? error.message : 'No se pudieron cargar las reglas de venta.');

    } finally {

      setLoading(false);

    }

  }, []);




  useEffect(() => {

    if (open) void loadReglas();

  }, [open, loadReglas]);




  useEffect(() => {

    if (!open || form || editingCodigo) return;

    setForm(emptyForm);

  }, [open, form, editingCodigo, emptyForm]);




  useEffect(() => {

    if (!open || loadingTipos || !form || editingCodigo) return;

    const permitidos = new Set(tiposActivos.map((t) => t.codigo));

    if (!permitidos.size) return;

    if (form.tipo && permitidos.has(form.tipo)) return;

    setForm((prev) => (prev ? { ...prev, tipo: tiposActivos[0].codigo } : prev));

  }, [open, loadingTipos, form, editingCodigo, tiposActivos]);




  const resetForm = (): void => {

    setEditingCodigo(null);

    setForm(emptyForm);

  };




  const startEdit = (regla: ReglaVenta): void => {

    setEditingCodigo(regla.codigo);

    setForm({

      codigo: regla.codigo,

      nombre: regla.nombre,

      descripcion: regla.descripcion || '',

      tipo: regla.tipo,

      valor: 0,

      aplicaEnCarrito: regla.aplicaEnCarrito !== false,

      orden: Number(regla.orden || 0),

      estado: regla.estado !== false,

    });

  };




  const handleSave = async (): Promise<void> => {

    if (!form) return;

    setSaving(true);

    try {

      if (editingCodigo) {

        await reglasVentasService.actualizar(editingCodigo, form);

        toast.success('Regla de venta actualizada');

      } else {

        await reglasVentasService.crear(form);

        toast.success('Regla de venta creada');

      }

      resetForm();

      await loadReglas();

      onChanged?.();

    } catch (error) {

      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar la regla.');

    } finally {

      setSaving(false);

    }

  };




  const handleDelete = async (regla: ReglaVenta): Promise<void> => {

    if (regla.esSistema) {

      toast.info('Las reglas de sistema no se pueden eliminar.');

      return;

    }

    try {

      await reglasVentasService.eliminar(regla.codigo);

      toast.success('Regla eliminada');

      if (editingCodigo === regla.codigo) resetForm();

      await loadReglas();

      onChanged?.();

    } catch (error) {

      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar la regla.');

    }

  };

  return {
    tiposActivos,
    tiposEnSelect,
    resetForm,
    startEdit,
    handleSave,
    handleDelete,
    reglas,
    loading,
    saving,
    editingCodigo,
    form,
    setForm,
    setTiposRefreshKey,
    tipoModalOpen,
    setTipoModalOpen,
    catalogosModalOpen,
    setCatalogosModalOpen,
    tipos,
    loadingTipos,
    labelPorCodigo,
  };
}
