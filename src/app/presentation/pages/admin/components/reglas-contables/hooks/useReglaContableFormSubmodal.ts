import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasContablesService, { type ReglaContable } from '@/app/services/reglasContablesService';
import productosService, { type BackendCategoria } from '@/app/services/productosService';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useAlcanceFormulario } from '@/app/hooks/useAlcanceFormulario';
import { useGuardarAlcanceFormulario } from '@/app/hooks/useGuardarAlcanceFormulario';
import { TenantOption, DraftRegla, draftInicial, draftDesdeRegistro, errorMessage, ReglaContableFormSubmodalProps } from './reglaContableFormSubmodalTipos';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de ReglaContableFormSubmodal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useReglaContableFormSubmodal(props: ReglaContableFormSubmodalProps) {
  const { open, onOpenChange, registro = null, onGuardada } = props;

  const esEdicion = Boolean(registro?.codigo);
  const capacidadAlcance = useAlcanceFormulario(open, 'reglas-contables');

  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('REGLA_CONTABLE', normalizePublicIdForApi(resolveEntityPublicId(registro)), open && esEdicion);

  const [draft, setDraft] = useState<DraftRegla>(draftInicial);

  const [submitting, setSubmitting] = useState(false);

  const [ayudaBasesVisible, setAyudaBasesVisible] = useState(false);

  const [tipoModalLocalOpen, setTipoModalLocalOpen] = useState(false);

  const [ambitoModalLocalOpen, setAmbitoModalLocalOpen] = useState(false);

  const [tarifaModalLocalOpen, setTarifaModalLocalOpen] = useState(false);

  const [tiposKeyLocal, setTiposKeyLocal] = useState(0);

  const [ambitosKeyLocal, setAmbitosKeyLocal] = useState(0);

  const [tarifasKeyLocal, setTarifasKeyLocal] = useState(0);

  const [categorias, setCategorias] = useState<BackendCategoria[]>([]);

  const [presetsDinamicos, setPresetsDinamicos] = useState<ReglaContable[]>([]);

  const [tenantOptions, setTenantOptions] = useState<TenantOption[]>([]);

  const [tenantsSel, setTenantsSel] = useState<string[]>([]);


  // Al abrir (o cambiar de registro): reinicia borrador y selección durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, registro], () => {
    if (!open) return;
    setDraft(registro ? draftDesdeRegistro(registro) : draftInicial);
    setTenantsSel([]);
    setAyudaBasesVisible(false);
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    if (!registro) {
      // Tenants de la rama del JWT (tenantjerarquiacounters). Sin selección aplica al tenant actual.
      reglasContablesService.listarTenantsAutorizables()
        .then((data) => setTenantOptions(data.map((t) => ({ value: t.tenantId, label: t.label }))))
        .catch(() => setTenantOptions([]));
    }
  }, [open, registro]);


  const toggleTenant = (id: string): void => {
    capacidadAlcance.marcarSucio(true);
    setTenantsSel((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };


  useEffect(() => {
    if (!open || !registro?.codigo) return;
    reglasContablesService.listarAplicacionesRegla(registro.codigo)
      .then(({ categoriasAplicacion, productosAplicacion }) => {
        setDraft((prev) => ({ ...prev, categoriasAplicacion, productosAplicacion }));
      })
      .catch(() => {
        // Sin aplicaciones parametrizadas aún; el draft queda con los arrays vacíos del estado inicial.
      });
  }, [open, registro?.codigo]);


  useEffect(() => {
    if (!open) return;
    productosService.listarCategorias()
      .then((data) => setCategorias(data))
      .catch((error) => {
        console.error('Error cargando categorias:', error);
        setCategorias([]);
      });
  }, [open]);


  useEffect(() => {
    if (!open || esEdicion) return;
    reglasContablesService.listarAdmin()
      .then((data) => setPresetsDinamicos(data))
      .catch(() => setPresetsDinamicos([]));
  }, [open, esEdicion]);



  const guardar = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    try {
      setSubmitting(true);
      const mostrarSelectorProductos = draft.aplicaEnCarrito || draft.aplicaEn === 'COMPRA';
      const categoriasAplicacion = mostrarSelectorProductos ? draft.categoriasAplicacion : [];
      // PUT/POST normal de la regla: sin categoriasAplicacion/productosAplicacion (esos campos ya no
      // se persisten en ReglaContable, viven en ReglaContableAplicacion). `categoriasAplicacion` es la
      // única excepción: se sigue enviando aquí de forma transitoria para que el backend sincronice
      // ProductoVentaRelacion (venta masiva) cuando aplicaEnCarrito está activo.
      const payloadBase = {
        nombre: draft.nombre.trim(),
        descripcion: draft.descripcion.trim(),
        tipo: draft.tipo,
        tarifaCodigo: draft.tarifaCodigo,
        tarifa: Number(draft.tarifa) || 0,
        montoFijo: Number(draft.montoFijo) || 0,
        baseCalculo: draft.baseCalculo,
        aplicaEn: draft.aplicaEn,
        aplicaEnCarrito: draft.aplicaEnCarrito,
        categoriasAplicacion,
        // Mecanismo de venta/carrito (ProductoVentaRelacion); solo aplica cuando aplicaEnCarrito.
        productosEspecificos: draft.aplicaEnCarrito ? draft.productosAplicacion : [],
        estado: draft.estado,
      };
      if (esEdicion && registro) {
        const { msg } = await reglasContablesService.actualizar(registro.codigo, payloadBase);
        toast.success(msg || `Regla "${registro.codigo}" actualizada.`);
      } else {
        const { msg } = await reglasContablesService.crear({
          codigo: draft.codigo.trim(),
          ...payloadBase,
          ...(tenantsSel.length > 0 ? { tenantIds: tenantsSel } : {}),
        });
        toast.success(msg || `Regla "${draft.codigo}" registrada.`);
      }
      // Segunda llamada: reemplaza el set de categorías/productos en ReglaContableAplicacion (fuente
      // de verdad que consume resolverTarifaAplicable, principalmente en ámbito COMPRA).
      // En creación sin selección no hay nada que reemplazar (y evita fallar si el tenant actual
      // no quedó incluido en los tenants autorizados).
      // Las aplicaciones por proveedor y sus responsabilidades DIAN se administran
      // en su panel independiente. Editar una tarifa no debe reemplazarlas.
      setDraft(draftInicial);
      onGuardada?.();
      onOpenChange(false);
    } catch (error) {
      console.error('Error guardando regla contable:', error);
      toast.error(
        errorMessage(error, esEdicion ? 'No se pudo actualizar la regla.' : 'No se pudo registrar la regla.')
      );
    } finally {
      setSubmitting(false);
    }
  };


  const handleOpenChange = (next: boolean): void => {
    if (!next) setDraft(draftInicial);
    onOpenChange(next);
  };


  const toggleCategoria = (categoriaId: string, checked: boolean): void => {
    setDraft((prev) => {
      const actual = new Set(prev.categoriasAplicacion);
      if (checked) actual.add(categoriaId);
      else actual.delete(categoriaId);
      return { ...prev, categoriasAplicacion: Array.from(actual), productosAplicacion: [] };
    });
  };

  useAjustarAlCambiar([open, esEdicion, capacidadAlcance.preferencia], () => {
    if (open && !esEdicion && capacidadAlcance.preferencia) setTenantsSel(capacidadAlcance.preferencia.tenantIds || []);
  }, { incluirMontaje: true });
  const guardadoAlcance = useGuardarAlcanceFormulario({ formulario: 'reglas-contables', capacidad: capacidadAlcance,
    onGuardado: onGuardada, valores: { tenantIds: tenantsSel }, bloqueado: submitting || bloqueo.soloLectura });
  return {
    ...guardadoAlcance,
    capacidadAlcance,
    esEdicion,
    bloqueo,
    toggleTenant,
    guardar,
    handleOpenChange,
    toggleCategoria,
    draft,
    setDraft,
    submitting,
    ayudaBasesVisible,
    setAyudaBasesVisible,
    tipoModalLocalOpen,
    setTipoModalLocalOpen,
    ambitoModalLocalOpen,
    setAmbitoModalLocalOpen,
    tarifaModalLocalOpen,
    setTarifaModalLocalOpen,
    tiposKeyLocal,
    setTiposKeyLocal,
    ambitosKeyLocal,
    setAmbitosKeyLocal,
    tarifasKeyLocal,
    setTarifasKeyLocal,
    categorias,
    presetsDinamicos,
    tenantOptions,
    tenantsSel,
  };
}
