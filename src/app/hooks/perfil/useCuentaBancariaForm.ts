import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import type { BankAccount, BankAccountType, WompiBankCatalogItem } from '@/types/common';
import { getPerfilSeguridadTipoDocumentos, getPerfilSeguridadListarTipoCuentaBancaria, getPerfilSeguridadListarBancosWompi, getPerfilSeguridadCuentaBancaria, getApi, deletePerfilSeguridadCuentaBancaria, API_BASE_URL } from '@/app/services/perfil/cuentaBancariaFormService';
import { formularioCuentaBancaria, payloadCuentaBancaria } from '@/app/services/perfil/cuentaBancariaFormulario';
import { EMPTY_FORM, type TipoDocumento, type FormState, type CuentaBancariaFormProps } from '@/app/types/perfil/cuentaBancaria';
import { useBancosRealtime } from '@/app/realtime/useBancosRealtime';

/** Campos del ámbito cuya propiedad se marca al recibir datos o abrir el borrador. */
type MarcaAlcance = 'cuentas' | 'catalogos' | 'bancos' | 'form';

/** Cuenta privada por sesion y catalogos compartidos: cada invalidacion recarga solo su responsabilidad. */
export function useCuentaBancariaForm({ token, scopeKey = '' }: CuentaBancariaFormProps) {
  // La identidad estable conserva el borrador al renovar JWT de la misma cuenta; sin ella se usa el token legacy.
  const claveContexto = scopeKey || token || 'sesion-cookie';
  // El ámbito es un objeto nuevo por contexto; se renueva durante el render al comparar con la clave previa (sin escribir refs).
  const [ambito, setAmbito] = useState(() => ({ key: claveContexto }));
  let scope = ambito;
  const cambioAmbito = ambito.key !== claveContexto;
  if (cambioAmbito) { scope = { key: claveContexto }; setAmbito(scope); }
  const contexto = useRef(scope), activo = useRef(false), operacion = useRef(false), borrador = useRef(0);
  const lecturaInicial = useRef(0), lecturaCuentas = useRef(0), lecturaBancos = useRef(0);
  // Marcas de propiedad por ámbito: el ref sirve a las funciones asíncronas y el estado espeja la marca para el render.
  const marcas = useRef<Partial<Record<MarcaAlcance, object>>>({});
  // El borrador vacío nace (y renace con cada ámbito) como propio del ámbito vigente.
  const [marcasVisibles, setMarcasVisibles] = useState<Partial<Record<MarcaAlcance, object>>>(() => ({ form: scope }));
  const marcar = (campo: MarcaAlcance) => {
    marcas.current[campo] = scope;
    setMarcasVisibles(previo => previo[campo] === scope ? previo : { ...previo, [campo]: scope });
  };
  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumento[]>([]), [tiposCuenta, setTiposCuenta] = useState<BankAccountType[]>([]);
  const [bancosCatalogo, setBancosCatalogo] = useState<WompiBankCatalogItem[]>([]), [cuentas, setCuentas] = useState<BankAccount[]>([]);
  const [cargandoInicial, setCargandoInicial] = useState(true), [cargandoCuentas, setCargandoCuentas] = useState(false), [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null), [deleteId, cambiarDeleteId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false), [form, setForm] = useState<FormState>(() => ({ ...EMPTY_FORM, es_principal: true }));
  const deleteActual = useRef(deleteId);
  // Al cambiar de contexto se descartan datos y borrador del anterior durante el render; el efecto solo toca refs y lee.
  if (cambioAmbito) {
    setMarcasVisibles(previo => ({ ...previo, form: scope }));
    setCuentas([]); setBancosCatalogo([]); setTiposDocumento([]); setTiposCuenta([]); cambiarDeleteId(null); setCargandoCuentas(false);
    setForm({ ...EMPTY_FORM, es_principal: true }); setEditingId(null); setShowForm(false); setCargandoInicial(true);
  }
  // Sincroniza el ámbito vigente antes que el resto de efectos de este hook (se declara primero).
  useEffect(() => { contexto.current = scope; });
  useEffect(() => { deleteActual.current = deleteId; }, [deleteId]);
  const actual = () => activo.current && contexto.current === scope;
  const setDeleteId = (id: string | null) => {
    if (!actual()) return;
    // La seleccion cambia antes del siguiente render: una respuesta pendiente no debe cerrar otra confirmacion.
    deleteActual.current = id; cambiarDeleteId(id);
  };
  useEffect(() => { activo.current = true; return () => { activo.current = false; }; }, []);
  const limpiarForm = () => {
    ++borrador.current; marcar('form');
    setForm({ ...EMPTY_FORM, es_principal: marcas.current.cuentas !== scope || cuentas.length === 0 });
    setEditingId(null); setShowForm(false);
  };
  /** Carga inicial del contexto; `cargandoInicial` ya está marcado (montaje o cambio de ámbito). */
  const loadData = (): Promise<void> => {
    if (!actual()) return Promise.resolve();
    const inicial = ++lecturaInicial.current, bancos = ++lecturaBancos.current, cuentasToken = ++lecturaCuentas.current;
    return Promise.all([
      getPerfilSeguridadTipoDocumentos(API_BASE_URL), getPerfilSeguridadListarTipoCuentaBancaria(API_BASE_URL),
      getPerfilSeguridadListarBancosWompi(API_BASE_URL), getPerfilSeguridadCuentaBancaria(API_BASE_URL),
    ])
      .then(([tiposDocRes, tiposCuentaRes, bancosRes, cuentasRes]) => {
        if (!actual() || inicial !== lecturaInicial.current) return;
        marcar('catalogos');
        if (tiposDocRes?.ok) setTiposDocumento(tiposDocRes.tipos || []);
        if (tiposCuentaRes?.ok) setTiposCuenta(tiposCuentaRes.tipos || []);
        if (bancosRes?.ok && bancos === lecturaBancos.current) { marcar('bancos'); setBancosCatalogo(bancosRes.bancos || []); }
        if (cuentasRes?.ok && cuentasToken === lecturaCuentas.current) { marcar('cuentas'); setCuentas(cuentasRes.cuentas || []); }
      })
      .catch(() => { if (actual() && inicial === lecturaInicial.current) toast.error('No se pudo cargar la configuración bancaria'); })
      .finally(() => { if (actual() && inicial === lecturaInicial.current) setCargandoInicial(false); });
  };
  const refrescarCuentas = async () => {
    const lectura = ++lecturaCuentas.current; setCargandoCuentas(true);
    try {
      const res = await getPerfilSeguridadCuentaBancaria(API_BASE_URL);
      if (!actual() || lectura !== lecturaCuentas.current) return;
      if (res?.ok) { marcar('cuentas'); setCuentas(res.cuentas || []); }
      else toast.error(res?.msg || 'No se pudieron cargar las cuentas bancarias');
    } catch { if (actual() && lectura === lecturaCuentas.current) toast.error('No se pudieron cargar las cuentas bancarias'); }
    finally { if (actual() && lectura === lecturaCuentas.current) setCargandoCuentas(false); }
  };
  const lecturaViva = useRef(0);
  /** Relee las cuentas sin indicador de carga ni avisos; nunca toca el formulario abierto. */
  const recargarCuentas = async () => {
    if (!actual() || marcas.current.cuentas !== scope) return;
    const viva = ++lecturaViva.current, lectura = lecturaCuentas.current;
    try {
      const res = await getPerfilSeguridadCuentaBancaria(API_BASE_URL);
      if (!actual() || viva !== lecturaViva.current || lectura !== lecturaCuentas.current || !res?.ok) return;
      const lista: BankAccount[] = res.cuentas || [];
      setCuentas(previo => JSON.stringify(previo) === JSON.stringify(lista) ? previo : lista);
    } catch { /* se conservan las cuentas que ya se ven */ }
  };
  /** Relee en silencio los tipos de documento del catálogo. */
  const recargarTiposDocumento = async () => {
    if (!actual() || marcas.current.catalogos !== scope) return;
    try {
      const res = await getPerfilSeguridadTipoDocumentos(API_BASE_URL);
      if (!actual() || !res?.ok) return;
      const lista: TipoDocumento[] = res.tipos || [];
      setTiposDocumento(previo => JSON.stringify(previo) === JSON.stringify(lista) ? previo : lista);
    } catch { /* se conserva el catálogo que ya se ve */ }
  };
  useEffect(() => {
    // La parte en refs del reinicio por contexto (borrador, propiedad del formulario y selección a borrar).
    ++borrador.current; marcas.current.form = scope; deleteActual.current = null;
    void loadData();
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    const lecturaInicialCierre = lecturaInicial; const lecturaCuentasCierre = lecturaCuentas; const lecturaBancosCierre = lecturaBancos; return () => { ++lecturaInicialCierre.current; ++lecturaCuentasCierre.current; ++lecturaBancosCierre.current; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Reinicia y carga solo al cambiar el contexto; loadData y scope se recrean o derivan en cada render.
  }, [claveContexto]);
  useBancosRealtime('wompi', async () => {
    if (!actual()) return;
    const lectura = ++lecturaBancos.current;
    try {
      const res = await getPerfilSeguridadListarBancosWompi(API_BASE_URL);
      if (!actual() || lectura !== lecturaBancos.current) return;
      if (res?.ok) { marcar('bancos'); setBancosCatalogo(res.bancos || []); }
    } catch { if (actual() && lectura === lecturaBancos.current) toast.error('No se pudo cargar el catálogo bancario'); }
  });
  const handleInputChange = (field: keyof FormState, value: string | boolean) => {
    if (!actual()) return;
    ++borrador.current; marcar('form'); setForm(prev => ({ ...prev, [field]: value }));
  };
  const handleBancoChange = (codigo: string) => {
    if (!actual()) return;
    ++borrador.current; marcar('form');
    const banco = bancosCatalogo.find(item => item.wompiBankId === codigo);
    setForm(prev => ({ ...prev, banco_codigo: codigo, banco: banco?.nombre || '' }));
  };
  const handleCreate = () => { if (actual()) { limpiarForm(); setShowForm(true); } };
  const handleEdit = (cuenta: BankAccount) => {
    if (!actual()) return;
    ++borrador.current; marcar('form');
    setEditingId(cuenta.iud); setForm(formularioCuentaBancaria(cuenta, bancosCatalogo)); setShowForm(true);
  };
  const handleSubmit = async () => {
    if (!actual() || marcas.current.form !== scope || operacion.current) return;
    operacion.current = true; const version = borrador.current; setSaving(true);
    try {
      const endpoint = editingId ? `${API_BASE_URL}/perfil/seguridad/cuenta-bancaria/${editingId}` : `${API_BASE_URL}/perfil/seguridad/cuenta-bancaria`;
      const res = await getApi(endpoint, editingId, payloadCuentaBancaria(form, bancosCatalogo));
      if (!actual()) return;
      if (!res?.ok) { toast.error(res?.msg || 'No se pudo guardar la cuenta bancaria'); return; }
      toast.success(res.msg || 'Cuenta bancaria guardada correctamente');
      // Si el usuario abrio o edito otro borrador mientras esperaba, no se descarta ese trabajo.
      if (version === borrador.current) limpiarForm();
      await refrescarCuentas();
    } catch (error) { if (actual()) toast.error(error instanceof Error ? error.message : 'Error guardando la cuenta bancaria'); }
    finally { operacion.current = false; if (activo.current) setSaving(false); }
  };
  const handleDelete = async () => {
    if (!actual() || !deleteId || deleteActual.current !== deleteId || operacion.current) return;
    operacion.current = true; const version = borrador.current; setSaving(true);
    try {
      const res = await deletePerfilSeguridadCuentaBancaria(API_BASE_URL, deleteId);
      if (!actual()) return;
      if (!res?.ok) { toast.error(res?.msg || 'No se pudo eliminar la cuenta bancaria'); return; }
      toast.success(res.msg || 'Cuenta bancaria eliminada');
      if (deleteActual.current === deleteId) setDeleteId(null);
      if (editingId === deleteId && version === borrador.current) limpiarForm();
      await refrescarCuentas();
    } catch (error) { if (actual()) toast.error(error instanceof Error ? error.message : 'Error eliminando la cuenta bancaria'); }
    finally { operacion.current = false; if (activo.current) setSaving(false); }
  };
  const cuentaPrincipal = useMemo(() => cuentas.find(cuenta => cuenta.es_principal) || null, [cuentas]);
  return {
    recargarCuentas, recargarTiposDocumento,
    cuentaPrincipal: marcasVisibles.cuentas === scope ? cuentaPrincipal : null,
    resetForm: () => { if (actual()) limpiarForm(); }, handleInputChange, handleBancoChange, handleCreate, handleEdit, handleSubmit, handleDelete,
    tiposDocumento: marcasVisibles.catalogos === scope ? tiposDocumento : [], tiposCuenta: marcasVisibles.catalogos === scope ? tiposCuenta : [],
    bancosCatalogo: marcasVisibles.bancos === scope ? bancosCatalogo : [], cuentas: marcasVisibles.cuentas === scope ? cuentas : [],
    loading: cargandoInicial || cargandoCuentas, saving,
    editingId: marcasVisibles.form === scope ? editingId : null, deleteId: marcasVisibles.form === scope ? deleteId : null, setDeleteId,
    showForm: marcasVisibles.form === scope && showForm, form: marcasVisibles.form === scope ? form : EMPTY_FORM,
  };
}
