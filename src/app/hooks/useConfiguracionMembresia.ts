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
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { type BackendTipoProducto } from '@/app/services/productosService';
import { useReglasContables } from '@/app/hooks/useReglasContables';
import { type MembresiaPrecioRow, type MonedaRow, type VigenciaAtribucionRow } from '@/app/services/admin/parametrizacionMembresiaApi';
import { cargarOpcionesPagoMembresia, deleteApi, deleteMembresiaSeguridadParametrizacionTiposPago, deleteApi2, putApi } from '@/app/services/admin/configuracionmembresiaService';
interface CrearForm {
    renovacion: RenovacionForm;
    emailInvitado: string;
    pagoEfectivoRecibido: boolean;
    nombreMembresia: string;
    descripcion: string;
    beneficios: string[];
    precioMembresia: string;
    tipoPagos: string;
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
    nombreMembresia: '',
    descripcion: '',
    beneficios: [...DEFAULT_MEMBERSHIP_BENEFITS],
    precioMembresia: '',
    tipoPagos: '',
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

    const [loadingAccion, setLoadingAccion] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [formCrear, setFormCrear] = useState<CrearForm>(INITIAL_CREAR);

    // Las cargas de catálogos nacen en true porque sus lecturas arrancan al montar.
    // Monedas
    const [monedas, setMonedas] = useState<MonedaRow[]>([]);
    const [loadingMonedas, setLoadingMonedas] = useState(true);
    const [tiposPago, setTiposPago] = useState<TipoPagoOption[]>([]);
    const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);
    const [metodosPago, setMetodosPago] = useState<MetodoPagoOption[]>([]);
    const [referidoresAprobacion, setReferidoresAprobacion] = useState<ReferidorAprobacionOption[]>([]);
    const [politicasAprobacion, setPoliticasAprobacion] = useState<PoliticaAprobacionOption[]>([]);
    const [loadingAprobacion, setLoadingAprobacion] = useState(true);
    const [loadingOpcionesPago, setLoadingOpcionesPago] = useState(true);
    const [modalTipoPago, setModalTipoPago] = useState(false);
    const [tipoPagoDraft, setTipoPagoDraft] = useState<TipoPagoOption>({ codigo: '', nombre: '', descripcion: '', estado: true, duracionHoras: null });
    const [duracionUnidad, setDuracionUnidad] = useState<'HORAS' | 'DIAS'>('DIAS');
    const [guardandoTipoPago, setGuardandoTipoPago] = useState(false);
    const [eliminandoTipoPagoCodigo, setEliminandoTipoPagoCodigo] = useState<string | null>(null);
    const [vigencias, setVigencias] = useState<VigenciaAtribucionRow[]>([]);
    const [modalVigencia, setModalVigencia] = useState(false);
    const [vigenciaEditandoId, setVigenciaEditandoId] = useState<string | null>(null);
    const [vigenciaDraft, setVigenciaDraft] = useState({ nombre: '', tipo: 'CON_LIMITE' as 'CON_LIMITE' | 'SIN_LIMITE', valor: '24', unidad: 'HORAS' as 'MINUTOS' | 'HORAS' | 'DIAS' });

    const [detalleVisibleId, setDetalleVisibleId] = useState<string | null>(null);

    // Tabla de membresías
    const [membresias, setMembresias] = useState<MembresiaPrecioRow[]>([]);
    const [loadingMembresias, setLoadingMembresias] = useState(true);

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

    // Cada `leerX` consulta sin marcar la carga (la usa el montaje); `cargarX` la marca y vuelve a leer.
    const leerMonedas = useCallback((): Promise<void> => listarMonedasMembresia()
        .then((rows) => { if (rows) setMonedas(rows); })
        .catch(() => { /* no bloqueante */ })
        .finally(() => { setLoadingMonedas(false); }), []);

    const cargarMonedas = useCallback(async () => {
        setLoadingMonedas(true);
        await leerMonedas();
    }, [leerMonedas]);

    const leerMembresias = useCallback((): Promise<void> => listarConfiguracionesMembresia()
        .then((filas) => { setMembresias(filas); })
        .catch(() => { /* no bloqueante */ })
        .finally(() => { setLoadingMembresias(false); }), []);

    const cargarMembresias = useCallback(async () => {
        setLoadingMembresias(true);
        await leerMembresias();
    }, [leerMembresias]);

    const leerOpcionesPago = useCallback((): Promise<void> => cargarOpcionesPagoMembresia()
        .then((res) => {
            setTiposPago(res.tiposPago);
            setMetodosPago(res.metodosPago);
        })
        .catch(() => { setTiposPago([]); })
        .finally(() => { setLoadingOpcionesPago(false); }), []);

    const cargarOpcionesPago = useCallback(async () => {
        setLoadingOpcionesPago(true);
        await leerOpcionesPago();
    }, [leerOpcionesPago]);

    const cargarTiposProducto = useCallback((): Promise<void> => listarTiposProductoMembresia()
        .then((tipos) => { setTiposProducto(tipos); })
        .catch(() => { setTiposProducto([]); }), []);

    const cargarVigencias = useCallback((): Promise<void> => listarVigenciasMembresia()
        .then((filas) => { setVigencias(filas); })
        .catch(() => { setVigencias([]); }), []);

    const VIGENCIA_VACIA = { nombre: '', tipo: 'CON_LIMITE' as 'CON_LIMITE' | 'SIN_LIMITE', valor: '24', unidad: 'HORAS' as 'MINUTOS' | 'HORAS' | 'DIAS' };

    const guardarVigencia = async () => {
        const editando = Boolean(vigenciaEditandoId);
        try {
        await guardarVigenciaMembresia(vigenciaEditandoId, vigenciaDraft);
        toast.success(editando ? 'Vigencia actualizada correctamente.' : 'Vigencia creada correctamente.');
        setVigenciaEditandoId(null);
        setVigenciaDraft(VIGENCIA_VACIA);
        await cargarVigencias();
        } catch (error: unknown) {
            mostrarError((error as { message?: string } | null)?.message || (editando ? 'No se pudo actualizar la vigencia.' : 'No se pudo crear la vigencia.'));
        }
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
        const confirmacion = await Swal({
            title: '¿Eliminar vigencia?',
            text: `Se eliminará "${v.nombre}". Si algún precio o enlace ya la usa, se desactivará en lugar de borrarse.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
        });
        if (!confirmacion.isConfirmed) return;
        try {
            const res = await deleteApi(v);
            toast.success(res?.msg || 'Vigencia eliminada correctamente.');
            if (String(v.id) === vigenciaEditandoId) cancelarEdicionVigencia();
            if (formCrear.vigenciaAtribucionId === String(v.id)) updateCrear('vigenciaAtribucionId', '');
            await cargarVigencias();
        } catch (error: unknown) {
            mostrarError((error as { message?: string } | null)?.message || 'No se pudo eliminar la vigencia.');
        }
    };

    const leerOpcionesAprobacion = useCallback((): Promise<void> => cargarAprobacionMembresia()
        .then(({ referidores, politicas }) => {
            setReferidoresAprobacion(referidores);
            setPoliticasAprobacion(politicas);
        })
        .catch((error: unknown) => {
            setReferidoresAprobacion([]);
            setPoliticasAprobacion([]);
            mostrarError((error as { message?: string } | null)?.message || 'No se pudieron validar el referidor y sus políticas.');
        })
        .finally(() => { setLoadingAprobacion(false); }), []);

    const guardarTipoPago = async () => {
        setGuardandoTipoPago(true);
        try {
            await guardarTipoPagoMembresia(tipoPagoDraft);
            toast.success('Tipo de pago guardado.');
            setTipoPagoDraft({ codigo: '', nombre: '', descripcion: '', estado: true, duracionHoras: null });
            setDuracionUnidad('DIAS');
            await cargarOpcionesPago();
        } catch (error: unknown) {
            mostrarError((error as { message?: string } | null)?.message || 'No se pudo guardar el tipo de pago.');
        } finally {
            setGuardandoTipoPago(false);
        }
    };

    const eliminarTipoPago = async (tipo: TipoPagoOption) => {
        if (!tipo.codigo || eliminandoTipoPagoCodigo) return;
        const confirmacion = await Swal({
            title: '¿Eliminar tipo de pago?',
            text: `Se eliminará "${tipo.nombre}". Si alguna membresía ya lo usa, no se podrá eliminar hasta reasignarla.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#dc2626',
        });
        if (!confirmacion.isConfirmed) return;
        setEliminandoTipoPagoCodigo(tipo.codigo);
        try {
            await deleteMembresiaSeguridadParametrizacionTiposPago(tipo);
            toast.success('Tipo de pago eliminado.');
            setTiposPago(actuales => actuales.filter(t => t.codigo !== tipo.codigo));
            if (tipoPagoDraft.codigo === tipo.codigo) {
                setTipoPagoDraft({ codigo: '', nombre: '', descripcion: '', estado: true, duracionHoras: null });
                setDuracionUnidad('DIAS');
            }
        } catch (error: unknown) {
            mostrarError((error as { message?: string } | null)?.message || 'No se pudo eliminar el tipo de pago.');
        } finally {
            setEliminandoTipoPagoCodigo(null);
        }
    };

    useEffect(() => {
        void leerMonedas();
        void leerMembresias();
        void leerOpcionesPago();
        void cargarTiposProducto();
        void cargarVigencias();
    }, [leerMonedas, leerMembresias, leerOpcionesPago, cargarTiposProducto, cargarVigencias]);

    useEffect(() => {
        void leerOpcionesAprobacion();
    }, [leerOpcionesAprobacion]);

    // Tiempo real: tipos de pago, vigencias, métodos de pago, monedas, tipos de producto, reglas contables y la lista de
    // parametrizaciones se vuelven a consultar cuando cambian (en esta u otra sesión); el formulario en edición no se toca.
    const recargarCatalogos = useCallback(() => Promise.all([
        cargarMonedas(), cargarMembresias(), cargarOpcionesPago(), cargarTiposProducto(), cargarVigencias(),
    ]), [cargarMonedas, cargarMembresias, cargarOpcionesPago, cargarTiposProducto, cargarVigencias]);
    useParametrizacionRealtime(['enlace-ventas', 'membresia-parametrizacion'], recargarCatalogos);
    // Vigencias de atribución: se releen en silencio y se conservan las visibles si la consulta falla.
    useEventoRealtime('vigenciasAtribucion', () => {
        void listarVigenciasMembresia().then(setVigencias).catch(() => undefined);
    });

    const eliminarParametrizacion = async (m: MembresiaPrecioRow) => {
        if (loadingAccion) return;
        const confirmacion = await Swal({ title: 'Eliminar parametrizacion', text: 'Se eliminara permanentemente ' + m.nombreMembresia + '. Esta accion no se puede deshacer.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', cancelButtonText: 'Cancelar' });
        if (!confirmacion.isConfirmed) return;
        setLoadingAccion(m.id);
        try {
            await deleteApi2(m);
            await cargarMembresias();
        } catch (error: unknown) { mostrarError((error as { message?: string } | null)?.message || 'No se pudo eliminar la parametrizacion.'); }
        finally { setLoadingAccion(null); }
    };

    const cambiarSincronizacion = async (m: MembresiaPrecioRow) => {
        if (loadingAccion) return;
        setLoadingAccion(m.id);
        try {
            await putApi(m);
            toast.success(m.esPrecioDefault ? 'Sincronizaci?n Wompi desactivada.' : 'Membres?a sincronizada. La anterior qued? desactivada.');
            await cargarMembresias();
        } catch (err: unknown) {
            mostrarError((err as { message?: string } | null)?.message || 'No se pudo cambiar la sincronizaci?n.');
        } finally {
            setLoadingAccion(null);
        }
    };

    const cerrarEdicion = () => {
        if (loadingEditar) return;
        solicitudEdicion.current += 1;
        setModalAbierto(false); setCargandoDetalle(false);
    };
    const abrirEditar = async (m: MembresiaPrecioRow) => {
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
        } catch (err: unknown) {
            mostrarError((err as { message?: string } | null)?.message || 'Error al crear la membresía.');
        } finally {
            setLoadingAccion(null);
        }
    };

    const handleCrearParametrizacion = async () => {
        setLoadingAccion('parametrizar');
        try {
            await crearConfiguracionMembresia(formCrear);
            toast.success('¡Parametrización de membresía creada exitosamente!');
            setFormCrear(prev => ({ ...INITIAL_CREAR, emailInvitado: prev.emailInvitado }));
            await cargarMembresias(); // refrescar tabla
        } catch (err: unknown) {
            mostrarError((err as { message?: string } | null)?.message || 'Error al crear la parametrización.');
        } finally {
            setLoadingAccion(null);
        }
    };

    const handleGuardarEdicion = async () => {
        if (!editandoId || !formOriginal || cargandoDetalle || loadingEditar) return;
        setLoadingEditar(true);
        try {
            const guardado = await guardarEdicionMembresia(editandoId, formEditar, formOriginal);
            if (!guardado) { setModalAbierto(false); return; }
            toast.success('¡Membresía actualizada correctamente!');
            setModalAbierto(false);
            await cargarMembresias();
        } catch (err: unknown) {
            mostrarError((err as { message?: string } | null)?.message || 'Error al actualizar.');
        } finally {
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
