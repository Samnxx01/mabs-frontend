import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { toast } from 'react-toastify';
import { useTiposReglaVenta } from '@/app/hooks/useTiposReglaVenta';
import reglasVentasService, { type ReglaVenta, type ReglaVentaPayload } from '@/app/services/reglasVentasService';
import { ReglasVentasModalProps } from './reglasVentasModalTipos';
import { useAlcanceFormulario } from '@/app/hooks/useAlcanceFormulario';
import { prepararPayloadAlcance } from '@/app/services/seleccionAlcanceFormulario';
import type { AlcanceFormulario } from '@/app/services/alcanceFormularioService';
import { useGuardarAlcanceFormulario } from '@/app/hooks/useGuardarAlcanceFormulario';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';

/**
 * Estado, efectos y acciones de ReglasVentasModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useReglasVentasModal(props: ReglasVentasModalProps) {
  const { open, onChanged } = props;
  const alcance = useAlcanceFormulario(open, 'reglas-ventas');

  const [reglas, setReglas] = useState<ReglaVenta[]>([]);


  const [loading, setLoading] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');


  const [saving, setSaving] = useState(false);


  const [editingCodigo, setEditingCodigo] = useState<string | null>(null);


  const [form, setForm] = useState<ReglaVentaPayload | null>(null);


  const [tiposRefreshKey, setTiposRefreshKey] = useState(0);


  const [tipoModalOpen, setTipoModalOpen] = useState(false);

  const [catalogosModalOpen, setCatalogosModalOpen] = useState(false);




  const { tipos, loading: loadingTipos, labelPorCodigo } = useTiposReglaVenta({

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




  /** Lee las reglas; quien la invoque decide si marca la carga antes. */
  const leerReglas = useCallback((): Promise<void> => reglasVentasService.listarAdmin()
    .then((data) => { setReglas(data); })
    .catch((error) => {
      setReglas([]);
      setErrorCarga(error instanceof Error ? error.message : 'No se pudieron cargar las reglas de venta.');

      toast.error(error instanceof Error ? error.message : 'No se pudieron cargar las reglas de venta.');
    })
    .finally(() => { setLoading(false); }), []);

  /** Recarga marcando la carga (acciones y tiempo real). */
  const loadReglas = useCallback((): Promise<void> => {
    setLoading(true);
    setErrorCarga('');
    return leerReglas();
  }, [leerReglas]);




  // Al abrir: marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, leerReglas], () => { if (open) { setLoading(true); setErrorCarga(''); } }, { incluirMontaje: true });
  useEffect(() => {
    if (open) void leerReglas();
  }, [open, leerReglas]);




  // Con el modal abierto y sin formulario ni edición en curso, se parte del formulario vacío.
  useAjustarAlCambiar([open, form, editingCodigo, emptyForm], () => {
    if (!open || form || editingCodigo) return;
    setForm({ ...emptyForm, ...alcance.preferencia });
  }, { incluirMontaje: true });




  useAjustarAlCambiar([open, loadingTipos, form, editingCodigo, tiposActivos], () => {

    if (!open || loadingTipos || !form || editingCodigo) return;

    const permitidos = new Set(tiposActivos.map((t) => t.codigo));

    if (!permitidos.size) return;

    if (form.tipo && permitidos.has(form.tipo)) return;

    setForm((prev) => (prev ? { ...prev, tipo: tiposActivos[0].codigo } : prev));

  }, { incluirMontaje: true });




  const resetForm = (): void => {
    alcance.marcarSucio(false);

    setEditingCodigo(null);

    setForm(emptyForm);

  };




  const startEdit = (regla: ReglaVenta): void => {
    if (regla.editable === false) { toast.info('Esta regla es compartida para uso. Su propietario conserva la edicion.'); return; }

    alcance.marcarSucio(false);
    setEditingCodigo(regla.codigo);

    setForm({

      codigo: regla.codigo,
        // Conserva el propietario cuando el listado incluye mas de un nivel tenant.
        tenantId: regla.tenantId,
        tenantPropietarioId: regla.tenantId,
        tenantIds: regla.tenantIds || [],

      nombre: regla.nombre,

      descripcion: regla.descripcion || '',

      tipo: regla.tipo,

      valor: 0,

      aplicaEnCarrito: regla.aplicaEnCarrito !== false,

      orden: Number(regla.orden || 0),

      estado: regla.estado !== false,

    });

  };




  // Los códigos pueden repetirse entre propietarios.
  const original = editingCodigo && reglas.find(r => r.codigo === editingCodigo && r.tenantId === form?.tenantId);
  const conservarTipo = Boolean(original && original.tipo === form?.tipo);

  // Los dos botones deben conservar los destinatarios si solo cambia el propietario.
  const soloPropietario = (campos: AlcanceFormulario) => {
    if (!original || !campos.tenantPropietarioId || campos.tenantPropietarioId === original.tenantId) return false;
    const previos = new Set([campos.tenantPropietarioId, ...(original.tenantIds || [])]);
    const actuales = new Set([campos.tenantPropietarioId, ...(campos.tenantIds || [])]);
    return previos.size === actuales.size && [...previos].every(id => actuales.has(id));
  };

  const handleSave = async (): Promise<void> => {

    if (!form) return;
    if (alcance.loading) { toast.info('Espera a que termine de cargar el alcance.'); return; }

    setSaving(true);

    try {

      if (editingCodigo) {

        // Omitir el alcance intacto y evitar sincronizar productos por cambios de texto.
        const cambios: Partial<ReglaVentaPayload> = prepararPayloadAlcance(form, {
          tenantId: alcance.tenantId, puedeParametrizar: alcance.puedeParametrizar && alcance.dirty,
        });
        if (form.tenantPropietarioId && form.tenantPropietarioId !== form.tenantId) {
          cambios.tenantPropietarioId = form.tenantPropietarioId;
          if (soloPropietario(form)) delete cambios.tenantIds;
        }
        if (conservarTipo) delete cambios.tipo;
        if (original && original.estado === form.estado) delete cambios.estado;
        if (original && (original.aplicaEnCarrito !== false) === form.aplicaEnCarrito) delete cambios.aplicaEnCarrito;
        await reglasVentasService.actualizar(editingCodigo, cambios);

        toast.success('Regla de venta actualizada');

      } else {

        await reglasVentasService.crear(prepararPayloadAlcance(form, alcance));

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
    if (regla.editable === false) { toast.info('No puedes eliminar una regla compartida de otro propietario.'); return; }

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

  // La invalidacion no pisa una edicion abierta en esta sesion.
  useParametrizacionRealtime(['reglas-ventas'], loadReglas, open && !saving, Boolean(editingCodigo));
  const cambiarAlcance = (seleccion: AlcanceFormulario) => {
    alcance.marcarSucio(true);
    setForm(prev => prev ? { ...prev, ...seleccion } : prev);
  };
  useAjustarAlCambiar([open, editingCodigo, alcance.preferencia], () => {
    if (open && !editingCodigo && alcance.preferencia) setForm(prev => prev ? { ...prev, ...alcance.preferencia } : prev);
  }, { incluirMontaje: true });
  /** Persiste solo alcance: no crea reglas incompletas ni exige nombre/tipo del borrador. */
  const { guardarAlcance: guardarSoloAlcance, guardandoAlcance } = useGuardarAlcanceFormulario({
    formulario: 'reglas-ventas', capacidad: alcance, valores: form || {}, tenantOriginal: form?.tenantId,
    bloqueado: saving || !form, onGuardado: async () => { await loadReglas(); onChanged?.(); },
    guardarRegistro: editingCodigo && form ? async campos => {
      const seleccion = soloPropietario(campos) ? { tenantPropietarioId: campos.tenantPropietarioId } : campos;
      const actualizada = await reglasVentasService.actualizar(editingCodigo, { ...seleccion, tenantId: form.tenantId });
      setForm(prev => prev ? { ...prev, tenantId: actualizada.tenantId, tenantPropietarioId: actualizada.tenantId, tenantIds: actualizada.tenantIds } : prev);
    } : undefined,
  });
  return {
    guardarSoloAlcance,
    guardandoAlcance,
    cambiarAlcance,
    tiposActivos,
    tiposEnSelect,
    conservarTipo,
    resetForm,
    startEdit,
    handleSave,
    handleDelete,
    reglas,
    errorCarga,
    loading,
    saving,
    editingCodigo,
    alcance,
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
