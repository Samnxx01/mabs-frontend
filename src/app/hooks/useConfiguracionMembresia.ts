/**
 * @module
 * Modelo de presentacion de Configuracionmembresia.
 * Coordina estado, efectos, recarga realtime, confirmaciones y notificaciones.
 * Delega validaciones, conversiones y persistencia a los servicios de membresia.
 */
import { formularioVigenciaMembresia, reglasContablesMembresia } from '@/app/services/admin/membresiaConfiguracionService';
import { actualizarBeneficioMembresia, duracionPagoEnHoras, valorDuracionPago, unidadDuracionPago } from '@/app/services/admin/membresiaEdicionService';
import { listarMonedasMembresia, listarConfiguracionesMembresia, listarTiposProductoMembresia, listarVigenciasMembresia, cargarAprobacionMembresia, cargarEdicionMembresia, crearCompraMembresia, crearConfiguracionMembresia, guardarEdicionMembresia, guardarTipoPagoMembresia, guardarVigenciaMembresia } from '@/app/services/admin/membresiaConfiguracionService';
import { type MetodoPagoOption, type TipoPagoOption } from '@/app/services/admin/membresiaEdicionService';
import { renovacionVacia, type RenovacionForm } from '@/app/services/admin/membresiaEdicionService';
import { type MembresiaEdicionForm } from '@/app/services/admin/membresiaEdicionService';
import { DEFAULT_MEMBERSHIP_BENEFITS } from '@/app/utils/membershipBenefits';
import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { type BackendTipoProducto } from '@/app/services/productosService';
import { useReglasContables } from '@/app/hooks/useReglasContables';
import { type MembresiaPrecioRow, type MonedaRow, type VigenciaAtribucionRow } from '@/app/services/admin/parametrizacionMembresiaApi';
import { cargarOpcionesPagoMembresia, deleteApi, deleteMembresiaSeguridadParametrizacionTiposPago, deleteApi2, putApi } from '@/app/services/admin/configuracionmembresiaService';
interface CrearForm {
    renovacion: RenovacionForm;
    emailInvitado: string;
    pagoEfectivoRecibido: boolean;
    referidorId: string;
    nombreMembresia: string;
    descripcion: string;
    beneficios: string[];
    precioMembresia: string;
    tipoPagos: string;
    vigenciaMembresiaId: string;
    tipoProducto: string;
    monedasId: string;
    metodosPagoCodigos: string[];
    vigenciaAtribucionId: string;
    reglaContableCodigo: string;
}
interface ReferidorAprobacionOption {
    id: string;
    codigoReferido: string;
    correo: string;
    nombre: string;
}
interface PoliticaAprobacionOption {
    id: string;
    codigo: string;
    dominio: string;
    efecto: string;
    decision: string;
}
type EditarForm = MembresiaEdicionForm;
const INITIAL_CREAR: CrearForm = {
    renovacion: renovacionVacia(),
    emailInvitado: '',
    pagoEfectivoRecibido: false,
    referidorId: '',
    nombreMembresia: '',
    descripcion: '',
    beneficios: [...DEFAULT_MEMBERSHIP_BENEFITS],
    precioMembresia: '',
    tipoPagos: '',
    vigenciaMembresiaId: '',
    tipoProducto: '',
    monedasId: '',
    metodosPagoCodigos: [],
    vigenciaAtribucionId: '',
    reglaContableCodigo: '',
};
const INITIAL_EDITAR: EditarForm = {
    renovacion: renovacionVacia(),
    nombreMembresia: '',
    descripcion: '',
    beneficios: [...DEFAULT_MEMBERSHIP_BENEFITS],
    precioMembresia: '',
    tipoPagos: '',
    vigenciaMembresiaId: '',
    tipoProducto: '',
    monedasId: '',
    metodosPagoCodigos: [],
    vigenciaAtribucionId: '',
    reglaContableCodigo: '',
};

/**
 * Services: membresiaConfiguracionService (consultas y casos de uso), configuracionmembresiaService (escrituras) y useReglasContables.
 * Llama al montar (cargas en paralelo; la aprobacion en otro efecto) y ante acciones del usuario o realtime. Los callbacks de carga no tienen dependencias.
 * Entrega: catalogos, filas, formularios, indicadores loading* y mensajes de error. Limpia: la suscripcion realtime la retira useParametrizacionRealtime; las peticiones no se abortan (el detalle de edicion descarta respuestas obsoletas).
 */
export function useConfiguracionMembresia() {
    const accionEnCurso = useRef(false);
    const edicionEnCurso = useRef(false);
    const tipoPagoEnCurso = useRef(false);
    const vigenciaEnCurso = useRef(false);

    const [loadingAccion, setLoadingAccion] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [formCrear, setFormCrear] = useState<CrearForm>(INITIAL_CREAR);

    // Monedas
    const [monedas, setMonedas] = useState<MonedaRow[]>([]);
    const [loadingMonedas, setLoadingMonedas] = useState(false);
    const [tiposPago, setTiposPago] = useState<TipoPagoOption[]>([]);
    const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);
    const [metodosPago, setMetodosPago] = useState<MetodoPagoOption[]>([]);
    const [referidoresAprobacion, setReferidoresAprobacion] = useState<ReferidorAprobacionOption[]>([]);
    const [politicasAprobacion, setPoliticasAprobacion] = useState<PoliticaAprobacionOption[]>([]);
    const [referidoresConMembresia, setReferidoresConMembresia] = useState<{ id: string; correo: string; nombre: string }[]>([]);
    const [loadingAprobacion, setLoadingAprobacion] = useState(false);
    const [loadingOpcionesPago, setLoadingOpcionesPago] = useState(false);
    const [modalTipoPago, setModalTipoPago] = useState(false);
    const [tipoPagoDraft, setTipoPagoDraft] = useState<TipoPagoOption>({ codigo: '', nombre: '', descripcion: '', estado: true, duracionHoras: null });
    const [duracionUnidad, setDuracionUnidad] = useState<'MINUTOS' | 'HORAS' | 'DIAS'>('DIAS');
    const [guardandoTipoPago, setGuardandoTipoPago] = useState(false);
    const [eliminandoTipoPagoCodigo, setEliminandoTipoPagoCodigo] = useState<string | null>(null);
    const [vigencias, setVigencias] = useState<VigenciaAtribucionRow[]>([]);
    const [modalVigencia, setModalVigencia] = useState(false);
    const [vigenciaEditandoId, setVigenciaEditandoId] = useState<string | null>(null);
    const [vigenciaDraft, setVigenciaDraft] = useState({ nombre: '', tipo: 'CON_LIMITE' as 'CON_LIMITE' | 'SIN_LIMITE', valor: '24', unidad: 'HORAS' as 'MINUTOS' | 'HORAS' | 'DIAS' });

    const [detalleVisibleId, setDetalleVisibleId] = useState<string | null>(null);

    // Tabla de membresías
    const [membresias, setMembresias] = useState<MembresiaPrecioRow[]>([]);
    const [loadingMembresias, setLoadingMembresias] = useState(false);

    // Modal de edición
    const solicitudEdicion = useRef(0);
    const [detalleEdicion, setDetalleEdicion] = useState<MembresiaPrecioRow | null>(null);
    const [formOriginal, setFormOriginal] = useState<EditarForm | null>(null);
    const [cargandoDetalle, setCargandoDetalle] = useState(false);
    const [errorDetalle, setErrorDetalle] = useState('');
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [formEditar, setFormEditar] = useState<EditarForm>(INITIAL_EDITAR);
    const [loadingEditar, setLoadingEditar] = useState(false);
    const { reglas: todasLasReglas, loading: loadingReglasContables } = useReglasContables();
    const reglasContables = reglasContablesMembresia(todasLasReglas);

    const mostrarError = (texto: string) => {
        setErrorMsg(texto);
        toast.error(texto);
        setTimeout(() => setErrorMsg(null), 5000);
    };

    const cargarMonedas = useCallback(async () => {
        setLoadingMonedas(true);
        try {
            const rows = await listarMonedasMembresia();
            if (rows) setMonedas(rows);
        } catch { /* no bloqueante */ }
        finally { setLoadingMonedas(false); }
    }, []);

    const cargarMembresias = useCallback(async () => {
        setLoadingMembresias(true);
        try {
            setMembresias(await listarConfiguracionesMembresia());
        } catch { /* no bloqueante */ }
        finally { setLoadingMembresias(false); }
    }, []);

    const cargarOpcionesPago = useCallback(async () => {
        setLoadingOpcionesPago(true);
        try {
            const res = await cargarOpcionesPagoMembresia();
            setTiposPago(res.tiposPago);
            setMetodosPago(res.metodosPago);
        } catch {
            setTiposPago([]);
        } finally {
            setLoadingOpcionesPago(false);
        }
    }, []);

    const cargarTiposProducto = useCallback(async () => {
        try {
            setTiposProducto(await listarTiposProductoMembresia());
        } catch {
            setTiposProducto([]);
        }
    }, []);

    const cargarVigencias = useCallback(async () => {
        try {
            setVigencias(await listarVigenciasMembresia());
        } catch { setVigencias([]); }
    }, []);

    const VIGENCIA_VACIA = { nombre: '', tipo: 'CON_LIMITE' as 'CON_LIMITE' | 'SIN_LIMITE', valor: '24', unidad: 'HORAS' as 'MINUTOS' | 'HORAS' | 'DIAS' };

    const guardarVigencia = async () => {
        if (vigenciaEnCurso.current) return;
        vigenciaEnCurso.current = true;
        const editando = Boolean(vigenciaEditandoId);
        try {
        await guardarVigenciaMembresia(vigenciaEditandoId, vigenciaDraft);
        toast.success(editando ? 'Vigencia actualizada correctamente.' : 'Vigencia creada correctamente.');
        setVigenciaEditandoId(null);
        setVigenciaDraft(VIGENCIA_VACIA);
        await cargarVigencias();
        } catch (error: any) {
            mostrarError(error.message || (editando ? 'No se pudo actualizar la vigencia.' : 'No se pudo crear la vigencia.'));
        } finally { vigenciaEnCurso.current = false; }
    };

    const editarVigencia = (v: VigenciaAtribucionRow) => {
        setVigenciaEditandoId(String(v.id));
        setVigenciaDraft(formularioVigenciaMembresia(v));
    };

    const cancelarEdicionVigencia = () => {
        setVigenciaEditandoId(null);
        setVigenciaDraft(VIGENCIA_VACIA);
    };

    const eliminarVigencia = async (v: VigenciaAtribucionRow) => {
        if (vigenciaEnCurso.current) return;
        const confirmacion = await Swal({
            title: '¿Eliminar vigencia?',
            text: `Se eliminará "${v.nombre}". Si algún precio o enlace ya la usa, se desactivará en lugar de borrarse.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
        });
        if (!confirmacion.isConfirmed || vigenciaEnCurso.current) return;
        vigenciaEnCurso.current = true;
        try {
            const res = await deleteApi(v);
            toast.success(res?.msg || 'Vigencia eliminada correctamente.');
            if (String(v.id) === vigenciaEditandoId) cancelarEdicionVigencia();
            if (formCrear.vigenciaAtribucionId === String(v.id)) updateCrear('vigenciaAtribucionId', '');
            await cargarVigencias();
        } catch (error: any) {
            mostrarError(error.message || 'No se pudo eliminar la vigencia.');
        } finally { vigenciaEnCurso.current = false; }
    };

    const cargarOpcionesAprobacion = useCallback(async () => {
        setLoadingAprobacion(true);
        try {
            const { referidores, politicas, referidoresConMembresia: afiliados } = await cargarAprobacionMembresia();
            setReferidoresConMembresia(afiliados);
            setReferidoresAprobacion(referidores);
            setPoliticasAprobacion(politicas);
        } catch (error: any) {
            setReferidoresAprobacion([]);
            setPoliticasAprobacion([]);
            setReferidoresConMembresia([]);
            mostrarError(error.message || 'No se pudieron validar el referidor y sus políticas.');
        } finally {
            setLoadingAprobacion(false);
        }
    }, []);

    const guardarTipoPago = async () => {
        if (tipoPagoEnCurso.current) return;
        tipoPagoEnCurso.current = true;
        setGuardandoTipoPago(true);
        try {
            await guardarTipoPagoMembresia(tipoPagoDraft);
            toast.success('Tipo de pago guardado.');
            setTipoPagoDraft({ codigo: '', nombre: '', descripcion: '', estado: true, duracionHoras: null });
            setDuracionUnidad('DIAS');
            await cargarOpcionesPago();
        } catch (error: any) {
            mostrarError(error.message || 'No se pudo guardar el tipo de pago.');
        } finally {
            tipoPagoEnCurso.current = false;
            setGuardandoTipoPago(false);
        }
    };

    const eliminarTipoPago = async (tipo: TipoPagoOption) => {
        if (!tipo.codigo || eliminandoTipoPagoCodigo || tipoPagoEnCurso.current) return;
        const confirmacion = await Swal({
            title: '¿Eliminar tipo de pago?',
            text: `Se eliminará "${tipo.nombre}". Si alguna membresía ya lo usa, no se podrá eliminar hasta reasignarla.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#dc2626',
        });
        if (!confirmacion.isConfirmed || tipoPagoEnCurso.current) return;
        tipoPagoEnCurso.current = true;
        setEliminandoTipoPagoCodigo(tipo.codigo);
        try {
            await deleteMembresiaSeguridadParametrizacionTiposPago(tipo);
            toast.success('Tipo de pago eliminado.');
            setTiposPago(actuales => actuales.filter(t => t.codigo !== tipo.codigo));
            if (tipoPagoDraft.codigo === tipo.codigo) {
                setTipoPagoDraft({ codigo: '', nombre: '', descripcion: '', estado: true, duracionHoras: null });
                setDuracionUnidad('DIAS');
            }
        } catch (error: any) {
            mostrarError(error.message || 'No se pudo eliminar el tipo de pago.');
        } finally {
            tipoPagoEnCurso.current = false;
            setEliminandoTipoPagoCodigo(null);
        }
    };

    useEffect(() => {
        cargarMonedas();
        cargarMembresias();
        cargarOpcionesPago();
        cargarTiposProducto();
        cargarVigencias();
    }, [cargarMonedas, cargarMembresias, cargarOpcionesPago, cargarTiposProducto, cargarVigencias]);

    useEffect(() => {
        cargarOpcionesAprobacion();
    }, [cargarOpcionesAprobacion]);

    // Tiempo real: tipos de pago, vigencias, métodos de pago, monedas, tipos de producto, reglas contables y la lista de
    // parametrizaciones se vuelven a consultar cuando cambian (en esta u otra sesión); el formulario en edición no se toca.
    const recargarCatalogos = useCallback(() => Promise.all([
        cargarMonedas(), cargarMembresias(), cargarOpcionesPago(), cargarTiposProducto(), cargarVigencias(),
    ]), [cargarMonedas, cargarMembresias, cargarOpcionesPago, cargarTiposProducto, cargarVigencias]);
    useParametrizacionRealtime(['enlace-ventas', 'membresia-parametrizacion'], recargarCatalogos);

    const eliminarParametrizacion = async (m: MembresiaPrecioRow) => {
        if (loadingAccion || accionEnCurso.current) return;
        const confirmacion = await Swal({ title: 'Eliminar parametrizacion', text: 'Se eliminara permanentemente ' + m.nombreMembresia + '. Esta accion no se puede deshacer.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', cancelButtonText: 'Cancelar' });
        if (!confirmacion.isConfirmed) return;
        if (accionEnCurso.current) return;
        accionEnCurso.current = true;
        setLoadingAccion(m.id);
        try {
            await deleteApi2(m);
            await cargarMembresias();
        } catch (error: any) { mostrarError(error.message || 'No se pudo eliminar la parametrizacion.'); }
        finally { accionEnCurso.current = false; setLoadingAccion(null); }
    };

    const cambiarSincronizacion = async (m: MembresiaPrecioRow) => {
        if (loadingAccion || accionEnCurso.current) return;
        accionEnCurso.current = true;
        setLoadingAccion(m.id);
        try {
            await putApi(m);
            toast.success(m.esPrecioDefault ? 'Sincronizaci?n Wompi desactivada.' : 'Membres?a sincronizada. La anterior qued? desactivada.');
            await cargarMembresias();
        } catch (err: any) {
            mostrarError(err.message || 'No se pudo cambiar la sincronizaci?n.');
        } finally {
            accionEnCurso.current = false;
            setLoadingAccion(null);
        }
    };

    const cerrarEdicion = () => {
        if (loadingEditar || edicionEnCurso.current) return;
        solicitudEdicion.current += 1;
        setModalAbierto(false); setCargandoDetalle(false);
    };
    const abrirEditar = async (m: MembresiaPrecioRow) => {
        if (edicionEnCurso.current) return;
        const solicitud = ++solicitudEdicion.current;
        setEditandoId(m.id); setFormEditar(INITIAL_EDITAR); setFormOriginal(null); setDetalleEdicion(null);
        setErrorDetalle(''); setCargandoDetalle(true); setModalAbierto(true);
        try {
            const { detalle, formulario } = await cargarEdicionMembresia(m.id);
            if (solicitud !== solicitudEdicion.current) return;
            setDetalleEdicion(detalle); setFormOriginal(formulario); setFormEditar(formulario);
        } catch (error) {
            if (solicitud === solicitudEdicion.current) setErrorDetalle(error instanceof Error ? error.message : 'No se pudo cargar la membresia.');
        } finally { if (solicitud === solicitudEdicion.current) setCargandoDetalle(false); }
    };

    const handleCrear = async () => {
        if (accionEnCurso.current) return;
        accionEnCurso.current = true;
        setLoadingAccion('crear');
        try {
            await crearCompraMembresia(formCrear, {
                cargando: loadingAprobacion, referidores: referidoresAprobacion.length, politicas: politicasAprobacion.length,
            });
            toast.success(
                formCrear.pagoEfectivoRecibido
                    ? '¡Pago en efectivo aprobado y membresía activada!'
                    : '¡Membresía creada correctamente!'
            );
            setFormCrear(INITIAL_CREAR);
        } catch (err: any) {
            mostrarError(err.message || 'Error al crear la membresía.');
        } finally {
            accionEnCurso.current = false;
            setLoadingAccion(null);
        }
    };

    const handleCrearParametrizacion = async () => {
        if (accionEnCurso.current) return;
        accionEnCurso.current = true;
        setLoadingAccion('parametrizar');
        try {
            await crearConfiguracionMembresia(formCrear);
            toast.success('¡Parametrización de membresía creada exitosamente!');
            setFormCrear(prev => ({ ...INITIAL_CREAR, emailInvitado: prev.emailInvitado }));
            await cargarMembresias(); // refrescar tabla
        } catch (err: any) {
            mostrarError(err.message || 'Error al crear la parametrización.');
        } finally {
            accionEnCurso.current = false;
            setLoadingAccion(null);
        }
    };

    const handleGuardarEdicion = async () => {
        if (!editandoId || !formOriginal || cargandoDetalle || loadingEditar || edicionEnCurso.current) return;
        edicionEnCurso.current = true;
        setLoadingEditar(true);
        try {
            const guardado = await guardarEdicionMembresia(editandoId, formEditar, formOriginal);
            if (!guardado) { setModalAbierto(false); return; }
            toast.success('¡Membresía actualizada correctamente!');
            setModalAbierto(false);
            await cargarMembresias();
        } catch (err: any) {
            mostrarError(err.message || 'Error al actualizar.');
        } finally {
            edicionEnCurso.current = false;
            setLoadingEditar(false);
        }
    };

    const updateCrear = <K extends keyof CrearForm,>(f: K, v: CrearForm[K]) => setFormCrear(p => ({ ...p, [f]: v }));
    const updateEditar = <K extends keyof EditarForm,>(f: K, v: EditarForm[K]) => setFormEditar(p => ({ ...p, [f]: v }));

    
    const actualizarBeneficioCrear = (index: number, texto: string) => updateCrear('beneficios', actualizarBeneficioMembresia(formCrear.beneficios, index, texto));
    const actualizarBeneficioEditar = (index: number, texto: string) => updateEditar('beneficios', actualizarBeneficioMembresia(formEditar.beneficios, index, texto));
    const duracionPagoValor = valorDuracionPago(tipoPagoDraft.duracionHoras, duracionUnidad);
    const cambiarDuracionPago = (valor: string) => setTipoPagoDraft(p => ({ ...p, duracionHoras: duracionPagoEnHoras(valor, duracionUnidad) }));
    const seleccionarDuracionPago = (horas: number) => {
        setTipoPagoDraft(p => ({ ...p, duracionHoras: horas }));
        setDuracionUnidad(unidadDuracionPago(horas));
    };
    return {
        actualizarBeneficioCrear,
        actualizarBeneficioEditar,
        seleccionarDuracionPago,
        duracionPagoValor,
        cambiarDuracionPago,
        loadingAccion,
        errorMsg,
        formCrear,
        monedas,
        loadingMonedas,
        tiposPago,
        tiposProducto,
        metodosPago,
        referidoresAprobacion,
        politicasAprobacion,
        referidoresConMembresia,
        loadingAprobacion,
        loadingOpcionesPago,
        modalTipoPago,
        setModalTipoPago,
        tipoPagoDraft,
        setTipoPagoDraft,
        duracionUnidad,
        setDuracionUnidad,
        guardandoTipoPago,
        eliminandoTipoPagoCodigo,
        vigencias,
        modalVigencia,
        setModalVigencia,
        vigenciaEditandoId,
        vigenciaDraft,
        setVigenciaDraft,
        detalleVisibleId,
        setDetalleVisibleId,
        membresias,
        loadingMembresias,
        detalleEdicion,
        formOriginal,
        cargandoDetalle,
        errorDetalle,
        modalAbierto,
        formEditar,
        loadingEditar,
        loadingReglasContables,
        reglasContables,
        cargarMembresias,
        guardarVigencia,
        editarVigencia,
        cancelarEdicionVigencia,
        eliminarVigencia,
        guardarTipoPago,
        eliminarTipoPago,
        eliminarParametrizacion,
        cambiarSincronizacion,
        cerrarEdicion,
        abrirEditar,
        handleCrear,
        handleCrearParametrizacion,
        handleGuardarEdicion,
        updateCrear,
        updateEditar,
    };
}

/** Forma del estado y acciones que devuelve `useConfiguracionMembresia` (la usan los componentes de sección). */
export type ConfiguracionMembresiaEstado = ReturnType<typeof useConfiguracionMembresia>;
