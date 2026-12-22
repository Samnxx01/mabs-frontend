import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { usePerfilRealtime } from '@/app/realtime/usePerfilRealtime';
import { type BankAccount, type BankAccountType, type ColombiaBankCatalogItem } from "@/types/common";
import { getPerfilSeguridadTipoDocumentos, getPerfilSeguridadListarTipoCuentaBancaria, getPerfilSeguridadListarBancosCatalogo, getPerfilSeguridadCuentaBancaria, getApi, deletePerfilSeguridadCuentaBancaria } from "@/app/services/perfil/cuentaBancariaFormService";
import { type TipoDocumento, type FormState, EMPTY_FORM, type CuentaBancariaFormProps, nombreBancoVisible, claveBanco, datosCuenta } from "@/app/application/perfil/cuentaBancaria";
import { API_BASE_URL } from "@/app/services/perfil/cuentaBancariaFormUtils";

/**
 * Estado, efectos y acciones de CuentaBancariaForm. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useCuentaBancariaForm(props: CuentaBancariaFormProps) {
  const { token } = props;

  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumento[]>([]);

  const [tiposCuenta, setTiposCuenta] = useState<BankAccountType[]>([]);

  const [bancosCatalogo, setBancosCatalogo] = useState<ColombiaBankCatalogItem[]>([]);

  const [cuentas, setCuentas] = useState<BankAccount[]>([]);

  const [loading, setLoading] = useState(true);

  /** Las cuentas no se pudieron consultar: no equivale a no tener ninguna. */
  const [errorCuentas, setErrorCuentas] = useState(false);

  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);


  const cuentaPrincipal = useMemo(
    () => cuentas.find((cuenta) => cuenta.es_principal) || null,
    [cuentas]
  );


  const bancoSeleccionado = useMemo(
    () => bancosCatalogo.find((item) => item.iud === form.banco_ref) || null,
    [bancosCatalogo, form.banco_ref]
  );


  const resetForm = () => {
    setForm({
      ...EMPTY_FORM,
      es_principal: cuentas.length === 0,
    });
    setEditingId(null);
    setShowForm(false);
  };


  const sesion = useRef(0);
  const lectura = useRef(0);

  // El listado en vivo puede terminar antes que los catálogos o que una carga anterior.
  const loadCuentas = async () => {
    const orden = ++lectura.current;
    try {
      const response = await getPerfilSeguridadCuentaBancaria(API_BASE_URL);
      if (orden !== lectura.current) return;
      setErrorCuentas(!response?.ok);
      if (response?.ok) setCuentas(response.cuentas || []);
    } catch (error) {
      if (orden !== lectura.current) return;
      setErrorCuentas(true);
      throw error;
    }
  };

  usePerfilRealtime(true, loadCuentas, 'cuentas');

  useEffect(() => {
    const actual = ++sesion.current;
    setLoading(true);
    setCuentas([]);
    setTiposDocumento([]);
    setTiposCuenta([]);
    setBancosCatalogo([]);
    setSaving(false);
    setEditingId(null);
    setShowForm(false);
    setForm(EMPTY_FORM);
    setDeleteId(null);
    setErrorCuentas(false);
    const cargar = async () => {
      try {
        const [documentos, tipos, bancos, lista] = await Promise.allSettled([
          getPerfilSeguridadTipoDocumentos(API_BASE_URL),
          getPerfilSeguridadListarTipoCuentaBancaria(API_BASE_URL),
          getPerfilSeguridadListarBancosCatalogo(API_BASE_URL),
          loadCuentas(),
        ]);
        if (sesion.current !== actual) return;
        if (documentos.status === 'fulfilled' && documentos.value?.ok) setTiposDocumento(documentos.value.tipos || []);
        if (tipos.status === 'fulfilled' && tipos.value?.ok) setTiposCuenta(tipos.value.tipos || []);
        if (bancos.status === 'fulfilled' && bancos.value?.ok) setBancosCatalogo(bancos.value.bancos || []);
        const fallo = [lista, bancos, tipos, documentos].find(res => res.status === 'rejected');
        if (fallo?.status === 'rejected') {
          toast.error(fallo.reason instanceof Error ? fallo.reason.message : 'No se pudo cargar la configuración bancaria');
        }
      } finally {
        if (sesion.current === actual) setLoading(false);
      }
    };
    void cargar();
    return () => {
      sesion.current++;
      lectura.current++;
    };
  }, [token]);


  const handleInputChange = (field: keyof FormState, value: string | boolean) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };


  /** Elige un banco del catálogo único: fija nombre, referencia y, si existe, el ID de Wompi (vacío si aún no hay equivalencia). */
  const handleSeleccionarBanco = (bancoRef: string) => {
    const banco = bancosCatalogo.find((item) => item.iud === bancoRef);
    setForm((prev) => ({
      ...prev,
      banco_ref: bancoRef,
      banco: banco ? nombreBancoVisible(banco) : '',
      banco_codigo: banco?.wompiBankId || '',
    }));
  };


  const handleCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      es_principal: cuentas.length === 0,
    });
    setShowForm(true);
  };


  const handleEdit = (cuenta: BankAccount) => {
    const tipoDocumentoId =
      typeof cuenta.tipo_documento === 'object'
        ? (cuenta.tipo_documento?._id || cuenta.tipo_documento?.iud || '')
        : '';

    // La cuenta guardada se reconoce primero por su ID de Wompi y, si no lo tiene, por el nombre del banco.
    const bancoSeleccionado =
      (cuenta.banco_codigo ? bancosCatalogo.find((item) => item.wompiBankId === cuenta.banco_codigo) : undefined)
      || bancosCatalogo.find((item) => claveBanco(nombreBancoVisible(item)) === claveBanco(cuenta.banco || ''));

    setEditingId(cuenta.iud);
    setForm({
      nombre_titular: cuenta.nombre_titular || '',
      tipo_documento: tipoDocumentoId,
      numero_documento: cuenta.numero_documento || '',
      banco: bancoSeleccionado ? nombreBancoVisible(bancoSeleccionado) : (cuenta.banco || ''),
      banco_ref: bancoSeleccionado?.iud || '',
      banco_codigo: bancoSeleccionado?.wompiBankId || cuenta.banco_codigo || '',
      tipo_cuenta_codigo: cuenta.tipo_cuenta_codigo || 'AHORROS',
      numero_cuenta: cuenta.numero_cuenta || '',
      correo_titular: cuenta.correo_titular || '',
      telefono_titular: cuenta.telefono_titular || '',
      es_principal: !!cuenta.es_principal,
      permite_pago_automatico: !!cuenta.permite_pago_automatico,
    });
    setShowForm(true);
  };


  const handleSubmit = async () => {
    const actual = sesion.current;
    try {
      setSaving(true);
      const payload = datosCuenta(form, bancoSeleccionado);

      const endpoint = editingId
        ? `${API_BASE_URL}/perfil/seguridad/cuenta-bancaria/${editingId}`
        : `${API_BASE_URL}/perfil/seguridad/cuenta-bancaria`;

      const response = await getApi(endpoint, editingId, payload);

      if (sesion.current !== actual) return;
      if (!response?.ok) {
        toast.error(response?.msg || 'No se pudo guardar la cuenta bancaria');
        return;
      }

      toast.success(response.msg || 'Cuenta bancaria guardada correctamente');
      resetForm();
      await loadCuentas();
    } catch (error: any) {
      if (sesion.current !== actual) return;
      toast.error(error?.message || 'Error guardando la cuenta bancaria');
    } finally {
      if (sesion.current === actual) setSaving(false);
    }
  };


  const handleDelete = async () => {
    if (!deleteId) return;

    const actual = sesion.current;
    try {
      setSaving(true);
      const response = await deletePerfilSeguridadCuentaBancaria(API_BASE_URL, deleteId);

      if (sesion.current !== actual) return;
      if (!response?.ok) {
        toast.error(response?.msg || 'No se pudo eliminar la cuenta bancaria');
        return;
      }

      toast.success(response.msg || 'Cuenta bancaria eliminada');
      setDeleteId(null);
      if (editingId === deleteId) resetForm();
      await loadCuentas();
    } catch (error: any) {
      if (sesion.current !== actual) return;
      toast.error(error?.message || 'Error eliminando la cuenta bancaria');
    } finally {
      if (sesion.current === actual) setSaving(false);
    }
  };

  return {
    cuentaPrincipal,
    resetForm,
    handleInputChange,
    handleSeleccionarBanco,
    bancoSeleccionado,
    handleCreate,
    handleEdit,
    handleSubmit,
    handleDelete,
    tiposDocumento,
    tiposCuenta,
    bancosCatalogo,
    cuentas,
    loading,
    errorCuentas,
    saving,
    editingId,
    deleteId,
    setDeleteId,
    showForm,
    form,
  };
}
