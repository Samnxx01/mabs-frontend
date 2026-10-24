import MembresiaDetalleDialog from './MembresiaDetalleDialog';
import MembresiaRenovacionFields from './MembresiaRenovacionFields';
import { renovacionVacia, payloadRenovacion, type RenovacionForm } from './membresiaEdicion';
import { cambiosMembresia, formularioMembresia, opcionesConValorGuardado, type MembresiaEdicionForm } from './membresiaEdicion';
import { DEFAULT_MEMBERSHIP_BENEFITS } from '@/app/utils/membershipBenefits';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { apiFetch } from '@/app/services/api';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import productosService, { type BackendTipoProducto } from '@/app/services/productosService';
import { useReglasContables } from '@/app/hooks/useReglasContables';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
    Popover, PopoverContent, PopoverHeader,
    PopoverTitle, PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import {
    Loader2, Plus, RefreshCw, Tag, AlertCircle, Pencil, Eye,
    Check, CheckCircle2, ChevronsUpDown, XCircle, DollarSign, ListFilter, CircleHelp, Trash2,
} from 'lucide-react';
import {
    MEMBRESIA_PRECIO_CREATE_URL,
    MEMBRESIA_PRECIO_LIST_URL,
    MEMBRESIA_OPCIONES_PAGO_URL,
    MEMBRESIA_VIGENCIAS_URL,
    MONEDAS_LIST_URL,
    membresiaPrecioUpdatePath,
    membresiaPrecioEliminarPath,
    normalizeMembresiaPrecioFromApi,
    normalizeMonedaFromApi,
    resolveMonedaIdForApiBody,
    type MembresiaPrecioApiRow,
    type MembresiaPrecioRow,
    type MonedaApiRow,
    type MonedaRow,
    type VigenciaAtribucionRow,
} from './parametrizacionMembresiaApi';
import { getAuthToken } from '@/app/services/sesionService';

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

interface MetodoPagoOption {
    codigo: string;
    nombre: string;
    descripcion?: string;
}
interface TipoPagoOption {
    codigo: string;
    nombre: string;
    descripcion?: string;
    estado?: boolean;
    /** Vigencia parametrizable en horas (ej: Diario=24, Quincenal=360, Mensual=720, Anual=8760). */
    duracionHoras?: number | null;
}

/** Presets de vigencia sugeridos para no tener que calcular las horas a mano. */
const PRESETS_DURACION_PAGO: { label: string; horas: number }[] = [
    { label: 'Diario', horas: 24 },
    { label: 'Quincenal', horas: 15 * 24 },
    { label: 'Mensual', horas: 30 * 24 },
    { label: 'Anual', horas: 365 * 24 },
];

const formatearDuracion = (horas: number | null | undefined): string => {
    if (!horas || horas <= 0) return 'Sin vigencia definida';
    if (horas % 24 === 0) {
        const dias = horas / 24;
        return `${dias} ${dias === 1 ? 'día' : 'días'} (${horas} h)`;
    }
    return `${horas} h`;
};

const normalizarTipoPago = (raw: unknown): TipoPagoOption | null => {
    if (typeof raw === 'string') {
        const nombre = raw.trim();
        return nombre ? { codigo: nombre, nombre, estado: true, duracionHoras: null } : null;
    }
    if (!raw || typeof raw !== 'object') return null;
    const row = raw as Record<string, unknown>;
    const nombre = String(row.nombre ?? row.tipo ?? row.tipoPagos ?? '').trim();
    if (!nombre) return null;
    const duracionRaw = row.duracionHoras;
    const duracionHoras = duracionRaw === null || duracionRaw === undefined || duracionRaw === ''
        ? null
        : Number(duracionRaw);
    return {
        codigo: String(row.codigo ?? row.id ?? row.iud ?? nombre).trim(),
        nombre,
        descripcion: String(row.descripcion ?? '').trim(),
        estado: row.estado !== false && row.activo !== false,
        duracionHoras: Number.isFinite(duracionHoras) ? duracionHoras : null,
    };
};

const normalizarPrecioDesdeCentavos = (valor: number | string | null | undefined) =>
    Number(valor || 0) / 100;

const fmt = (n: number) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(
        normalizarPrecioDesdeCentavos(n)
    );

const fmtFecha = (iso: string) =>
    new Date(iso).toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' });

export default function ConfiguracionMembresia() {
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
    const [loadingAprobacion, setLoadingAprobacion] = useState(false);
    const [loadingOpcionesPago, setLoadingOpcionesPago] = useState(false);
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
    const reglasContables = todasLasReglas.filter((regla) => ['MEMBRESIA', 'IMPUESTO_MEMREBSIA'].includes(String(regla.aplicaEn || '').trim().toUpperCase()));

    const mostrarError = (texto: string) => {
        setErrorMsg(texto);
        toast.error(texto);
        setTimeout(() => setErrorMsg(null), 5000);
    };

    const cargarMonedas = useCallback(async () => {
        setLoadingMonedas(true);
        try {
            const res = await apiFetch(MONEDAS_LIST_URL, { method: 'GET' });
            if (res?.monedas) {
                const rows = (res.monedas as MonedaApiRow[])
                    .map(normalizeMonedaFromApi)
                    .filter((m): m is MonedaRow =>
                        m !== null && m.estadoMoneda && m.activoWompi === true
                    );
                setMonedas(rows);
            }
        } catch { /* no bloqueante */ }
        finally { setLoadingMonedas(false); }
    }, []);

    const cargarMembresias = useCallback(async () => {
        setLoadingMembresias(true);
        try {
            const res = await apiFetch(MEMBRESIA_PRECIO_LIST_URL, { method: 'GET' });
            const raw = Array.isArray(res?.data) ? res.data as MembresiaPrecioApiRow[] : [];
            const rows = raw.map(normalizeMembresiaPrecioFromApi).filter((m): m is MembresiaPrecioRow => m !== null);
            setMembresias(rows);
        } catch { /* no bloqueante */ }
        finally { setLoadingMembresias(false); }
    }, []);

    const cargarOpcionesPago = useCallback(async () => {
        setLoadingOpcionesPago(true);
        try {
            const res = await apiFetch(MEMBRESIA_OPCIONES_PAGO_URL, { method: 'GET' });
            const data = res?.data ?? res ?? {};
            const tiposRaw = Array.isArray(data)
                ? data
                : (data.tiposPago ?? data.tipos ?? data.items ?? []);
            const tipos = (Array.isArray(tiposRaw) ? tiposRaw : [])
                .map(normalizarTipoPago)
                .filter((tipo): tipo is TipoPagoOption => tipo !== null);
            setTiposPago(tipos);
            setMetodosPago(Array.isArray(data.metodosPago) ? data.metodosPago : []);
        } catch {
            setTiposPago([]);
        } finally {
            setLoadingOpcionesPago(false);
        }
    }, []);

    const cargarTiposProducto = useCallback(async () => {
        try {
            const rows = await productosService.listarTiposProducto();
            setTiposProducto(rows.filter(tipo => tipo.estado !== false));
        } catch {
            setTiposProducto([]);
        }
    }, []);

    const cargarVigencias = useCallback(async () => {
        try {
            const res = await apiFetch(`${MEMBRESIA_VIGENCIAS_URL}?soloActivas=true`, { method: 'GET' });
            setVigencias(Array.isArray(res?.data) ? res.data.map((v: any) => ({ ...v, id: v.iud || v._id })) : []);
        } catch { setVigencias([]); }
    }, []);

    const VIGENCIA_VACIA = { nombre: '', tipo: 'CON_LIMITE' as 'CON_LIMITE' | 'SIN_LIMITE', valor: '24', unidad: 'HORAS' as 'MINUTOS' | 'HORAS' | 'DIAS' };

    const guardarVigencia = async () => {
        if (!vigenciaDraft.nombre.trim()) return mostrarError('Escribe el nombre de la vigencia.');
        const editando = Boolean(vigenciaEditandoId);
        try {
        await apiFetch(editando ? `${MEMBRESIA_VIGENCIAS_URL}/${vigenciaEditandoId}` : MEMBRESIA_VIGENCIAS_URL, { method: editando ? 'PUT' : 'POST', body: {
            nombre: vigenciaDraft.nombre,
            tipo: vigenciaDraft.tipo,
            valor: vigenciaDraft.tipo === 'CON_LIMITE' ? Number(vigenciaDraft.valor) : null,
            unidad: vigenciaDraft.tipo === 'CON_LIMITE' ? vigenciaDraft.unidad : null,
        }});
        toast.success(editando ? 'Vigencia actualizada correctamente.' : 'Vigencia creada correctamente.');
        setVigenciaEditandoId(null);
        setVigenciaDraft(VIGENCIA_VACIA);
        await cargarVigencias();
        } catch (error: any) {
            mostrarError(error.message || (editando ? 'No se pudo actualizar la vigencia.' : 'No se pudo crear la vigencia.'));
        }
    };

    const editarVigencia = (v: VigenciaAtribucionRow) => {
        setVigenciaEditandoId(String(v.id));
        setVigenciaDraft({
            nombre: v.nombre,
            tipo: v.tipo === 'SIN_LIMITE' ? 'SIN_LIMITE' : 'CON_LIMITE',
            valor: String(v.valor ?? 24),
            unidad: (v.unidad as 'MINUTOS' | 'HORAS' | 'DIAS') || 'HORAS',
        });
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
            const res = await apiFetch(`${MEMBRESIA_VIGENCIAS_URL}/${v.id}`, { method: 'DELETE' });
            toast.success(res?.msg || 'Vigencia eliminada correctamente.');
            if (String(v.id) === vigenciaEditandoId) cancelarEdicionVigencia();
            if (formCrear.vigenciaAtribucionId === String(v.id)) updateCrear('vigenciaAtribucionId', '');
            await cargarVigencias();
        } catch (error: any) {
            mostrarError(error.message || 'No se pudo eliminar la vigencia.');
        }
    };

    const cargarOpcionesAprobacion = useCallback(async () => {
        setLoadingAprobacion(true);
        try {
            const res = await apiFetch('/api/membresia/seguridad/aprobacion-efectivo/opciones', { method: 'GET' });
            const data = res?.data ?? {};
            const referidores = Array.isArray(data.referidores) ? data.referidores : [];
            const politicas = Array.isArray(data.politicas) ? data.politicas : [];
            setReferidoresAprobacion(referidores);
            setPoliticasAprobacion(politicas);
        } catch (error: any) {
            setReferidoresAprobacion([]);
            setPoliticasAprobacion([]);
            mostrarError(error.message || 'No se pudieron validar el referidor y sus políticas.');
        } finally {
            setLoadingAprobacion(false);
        }
    }, []);

    const guardarTipoPago = async () => {
        if (!tipoPagoDraft.nombre.trim()) {
            mostrarError('El nombre del tipo de pago es obligatorio.');
            return;
        }
        setGuardandoTipoPago(true);
        try {
            const codigo = tipoPagoDraft.codigo.trim();
            await apiFetch(
                codigo
                    ? `/api/membresia/seguridad/parametrizacion/tipos-pago/${encodeURIComponent(codigo)}`
                    : '/api/membresia/seguridad/parametrizacion/tipos-pago',
                {
                    method: codigo ? 'PUT' : 'POST',
                    body: {
                        codigo: codigo || undefined,
                        nombre: tipoPagoDraft.nombre.trim(),
                        descripcion: tipoPagoDraft.descripcion?.trim() || '',
                        duracionHoras: tipoPagoDraft.duracionHoras || null,
                        estado: tipoPagoDraft.estado !== false,
                    },
                }
            );
            toast.success('Tipo de pago guardado.');
            setTipoPagoDraft({ codigo: '', nombre: '', descripcion: '', estado: true, duracionHoras: null });
            setDuracionUnidad('DIAS');
            await cargarOpcionesPago();
        } catch (error: any) {
            mostrarError(error.message || 'No se pudo guardar el tipo de pago.');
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
            await apiFetch(`/api/membresia/seguridad/parametrizacion/tipos-pago/${encodeURIComponent(tipo.codigo)}`, {
                method: 'DELETE',
            });
            toast.success('Tipo de pago eliminado.');
            setTiposPago(actuales => actuales.filter(t => t.codigo !== tipo.codigo));
            if (tipoPagoDraft.codigo === tipo.codigo) {
                setTipoPagoDraft({ codigo: '', nombre: '', descripcion: '', estado: true, duracionHoras: null });
                setDuracionUnidad('DIAS');
            }
        } catch (error: any) {
            mostrarError(error.message || 'No se pudo eliminar el tipo de pago.');
        } finally {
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
        if (loadingAccion) return;
        const confirmacion = await Swal({ title: 'Eliminar parametrizacion', text: 'Se eliminara permanentemente ' + m.nombreMembresia + '. Esta accion no se puede deshacer.', icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', cancelButtonText: 'Cancelar' });
        if (!confirmacion.isConfirmed) return;
        setLoadingAccion(m.id);
        try {
            await apiFetch(membresiaPrecioEliminarPath(m.id), { method: 'DELETE' });
            await cargarMembresias();
        } catch (error: any) { mostrarError(error.message || 'No se pudo eliminar la parametrizacion.'); }
        finally { setLoadingAccion(null); }
    };

    const cambiarSincronizacion = async (m: MembresiaPrecioRow) => {
        if (loadingAccion) return;
        setLoadingAccion(m.id);
        try {
            await apiFetch(membresiaPrecioUpdatePath(m.id), {
                method: 'PUT', body: { esPrecioDefault: !m.esPrecioDefault },
            });
            toast.success(m.esPrecioDefault ? 'Sincronizaci?n Wompi desactivada.' : 'Membres?a sincronizada. La anterior qued? desactivada.');
            await cargarMembresias();
        } catch (err: any) {
            mostrarError(err.message || 'No se pudo cambiar la sincronizaci?n.');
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
            const response = await apiFetch(membresiaPrecioUpdatePath(m.id), { method: 'GET' });
            if (solicitud !== solicitudEdicion.current) return;
            const detalle = response?.data && normalizeMembresiaPrecioFromApi(response.data);
            if (!detalle) throw new Error('No se pudo cargar la membresia.');
            const formulario = formularioMembresia(detalle);
            setDetalleEdicion(detalle); setFormOriginal(formulario); setFormEditar(formulario);
        } catch (error) {
            if (solicitud === solicitudEdicion.current) setErrorDetalle(error instanceof Error ? error.message : 'No se pudo cargar la membresia.');
        } finally { if (solicitud === solicitudEdicion.current) setCargandoDetalle(false); }
    };

    const handleCrear = async () => {
        if (!formCrear.emailInvitado.trim()) {
            mostrarError('El email del invitado es obligatorio.');
            return;
        }
        if (loadingAprobacion || referidoresAprobacion.length !== 1 || politicasAprobacion.length !== 1) {
            mostrarError('USER_REFERIDOS_PADRE no tiene una política activa válida para Pipeline A / REFERIDOS.');
            return;
        }
        const token = getAuthToken();
        if (!token) {
            mostrarError('No hay sesión activa. Inicia sesión nuevamente.');
            return;
        }
        setLoadingAccion('crear');
        try {
            await apiFetch(`/api/membresia/seguridad/crear/crearmembresia/${token}`, {
                method: 'POST',
                body: {
                    emailInvitado: formCrear.emailInvitado.trim(),
                    pagoEfectivoRecibido: formCrear.pagoEfectivoRecibido,
                },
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
            setLoadingAccion(null);
        }
    };

    const handleCrearParametrizacion = async () => {
        if (!formCrear.nombreMembresia.trim()) {
            mostrarError('El nombre de la membresía es obligatorio.');
            return;
        }
        if (!formCrear.precioMembresia || Number(formCrear.precioMembresia) <= 0) {
            mostrarError('Ingresa un precio válido mayor a cero.');
            return;
        }
        if (!formCrear.monedasId) {
            mostrarError('Selecciona una moneda para crear la membresía.');
            return;
        }
        if (!formCrear.vigenciaAtribucionId) {
            mostrarError('Selecciona una vigencia de enlace parametrizada.');
            return;
        }
        setLoadingAccion('parametrizar');
        try {
            const body: Record<string, unknown> = {
                nombreMembresia: formCrear.nombreMembresia.trim(),
                descripcion: formCrear.descripcion.trim(),
                renovacion: payloadRenovacion(formCrear.renovacion),
                beneficios: formCrear.beneficios.map(texto => texto.trim()).filter(Boolean),
                precioMembresia: Number(formCrear.precioMembresia),
                tipoPagos: formCrear.tipoPagos || null,
                tipoProducto: formCrear.tipoProducto || null,
                metodosPagoCodigos: formCrear.metodosPagoCodigos,
                vigenciaAtribucionId: formCrear.vigenciaAtribucionId || null,
                reglaContableCodigo: formCrear.reglaContableCodigo || null,
            };
            if (formCrear.monedasId && formCrear.monedasId !== '__none__') {
                body.monedasId = resolveMonedaIdForApiBody(formCrear.monedasId);
            }
            await apiFetch(MEMBRESIA_PRECIO_CREATE_URL, {
                method: 'POST',
                body,
            });
            toast.success('¡Parametrización de membresía creada exitosamente!');
            setFormCrear(prev => ({ ...INITIAL_CREAR, emailInvitado: prev.emailInvitado }));
            await cargarMembresias(); // refrescar tabla
        } catch (err: any) {
            mostrarError(err.message || 'Error al crear la parametrización.');
        } finally {
            setLoadingAccion(null);
        }
    };

    const handleGuardarEdicion = async () => {
        if (!editandoId || !formOriginal || cargandoDetalle || loadingEditar) return;
        if (!formEditar.nombreMembresia.trim()) {
            mostrarError('El nombre es obligatorio.');
            return;
        }
        if (!formEditar.precioMembresia || Number(formEditar.precioMembresia) <= 0) {
            mostrarError('Ingresa un precio válido mayor a cero.');
            return;
        }
        if (!formEditar.monedasId && formOriginal.monedasId) {
            mostrarError('Selecciona una moneda para guardar la membresía.');
            return;
        }
        setLoadingEditar(true);
        try {
            const body = cambiosMembresia(formEditar, formOriginal);
            if (Object.keys(body).length === 0) { setModalAbierto(false); return; }
            await apiFetch(membresiaPrecioUpdatePath(editandoId), {
                method: 'PUT',
                body,
            });
            toast.success('¡Membresía actualizada correctamente!');
            setModalAbierto(false);
            await cargarMembresias();
        } catch (err: any) {
            mostrarError(err.message || 'Error al actualizar.');
        } finally {
            setLoadingEditar(false);
        }
    };

    const updateCrear = <K extends keyof CrearForm,>(f: K, v: CrearForm[K]) => setFormCrear(p => ({ ...p, [f]: v }));
    const updateEditar = <K extends keyof EditarForm,>(f: K, v: EditarForm[K]) => setFormEditar(p => ({ ...p, [f]: v }));

    return (
        <>
            <Card className="border border-border/50 shadow-sm">
                {/* Header */}
                <CardHeader className="pb-4 px-6 pt-5 border-b border-border/40">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <Tag className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                            <CardTitle className="text-sm font-semibold text-foreground">
                                Configuración de Membresías
                            </CardTitle>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Crear parametrizaciones y gestionar las existentes
                            </p>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="px-6 py-5 space-y-6">
                    {/* Error inline */}
                    {errorMsg && (
                        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg text-xs border bg-destructive/10 dark:bg-destructive/30 text-destructive dark:text-destructive border-destructive/20 dark:border-destructive">
                            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    {/* Sección 1: Comprar membresía */}
                    <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-semibold text-foreground">Comprar membresía</p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Genera la membresía para un usuario usando el token de la sesión activa.
                                </p>
                            </div>
                            <WidgetHelpButton
                                title="¿Cómo comprar una membresía?"
                                description="Crea una membresía para el usuario invitado utilizando tu sesión activa."
                                steps={[
                                    'Escribe el correo electrónico del usuario que recibirá la membresía.',
                                    'Verifica que el correo sea correcto y que tu sesión continúe activa.',
                                    'Pulsa Comprar membresía para completar la asignación.',
                                ]}
                            />
                        </div>
                        <FieldWrapper label="Email del invitado" required>
                            <Input
                                type="email"
                                placeholder="usuario@correo.com"
                                value={formCrear.emailInvitado}
                                onChange={e => updateCrear('emailInvitado', e.target.value)}
                                className="h-9 text-sm"
                            />
                        </FieldWrapper>
                        <div className="flex items-start gap-2 rounded-md border border-border/70 bg-muted/20 p-3">
                            <Checkbox
                                id="pago-efectivo-recibido"
                                checked={formCrear.pagoEfectivoRecibido}
                                onCheckedChange={checked => updateCrear('pagoEfectivoRecibido', checked === true)}
                                disabled={!!loadingAccion}
                            />
                            <div className="space-y-0.5">
                                <Label htmlFor="pago-efectivo-recibido" className="cursor-pointer text-xs font-semibold">
                                    Pago en efectivo recibido
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                    Registra el pago como APPROVED, activa la membresía y genera su factura.
                                </p>
                            </div>
                        </div>
                        <div className="rounded-md border border-border/70 bg-muted/20 p-3 text-xs">
                                {loadingAprobacion ? (
                                    <span className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Validando USER_REFERIDOS_PADRE y su política activa...</span>
                                ) : referidoresAprobacion.length === 1 && politicasAprobacion.length === 1 ? (
                                    <div className="space-y-1">
                                        <p className="font-semibold text-foreground">Referidor predeterminado: {referidoresAprobacion[0].nombre}</p>
                                        <p className="text-muted-foreground">Política activa: {politicasAprobacion[0].codigo} · {politicasAprobacion[0].efecto} ({politicasAprobacion[0].decision})</p>
                                        <p className="text-muted-foreground">Estos valores se resuelven en el backend y no se envían en el payload.</p>
                                    </div>
                                ) : (
                                    <p className="text-destructive">USER_REFERIDOS_PADRE no tiene una política activa válida para Pipeline A / REFERIDOS.</p>
                                )}
                        </div>
                        <GovernedButton actionId="membership.purchase"
                            size="sm" variant="outline"
                            onClick={handleCrear}
                            disabled={!!loadingAccion || loadingAprobacion || referidoresAprobacion.length !== 1 || politicasAprobacion.length !== 1}
                            className="gap-2"
                        >
                            {loadingAccion === 'crear'
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <Plus className="w-3.5 h-3.5" />
                            }
                            {formCrear.pagoEfectivoRecibido ? 'Aprobar membresía' : 'Comprar membresía'}
                        </GovernedButton>
                    </div>

                    <Separator />

                    {/* Sección 2: Parametrizar */}
                    <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-semibold text-foreground">Parametrizar membresía</p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Define el precio y condiciones de una nueva parametrización en el sistema.
                                </p>
                            </div>
                            <WidgetHelpButton
                                title="¿Cómo parametrizar una membresía?"
                                description="Define la oferta que estará disponible en el sistema y sus condiciones de cobro."
                                steps={[
                                    'Ingresa un nombre, un precio mayor a cero y una descripción clara.',
                                    'Selecciona el tipo de pago, producto, método de pago y la moneda correspondiente.',
                                    'Si el tipo de pago no existe, créalo con Parametrizar tipo de pago.',
                                    'Pulsa Crear membresía para guardar la nueva parametrización.',
                                ]}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FieldWrapper label="Nombre de la membresía" required>
                                <Input
                                    placeholder="Membresía Premium"
                                    value={formCrear.nombreMembresia}
                                    onChange={e => updateCrear('nombreMembresia', e.target.value)}
                                    className="h-9 text-sm"
                                />
                            </FieldWrapper>
                            <FieldWrapper label="Precio" required>
                                <Input
                                    type="number" min={1}
                                    placeholder="2000"
                                    value={formCrear.precioMembresia}
                                    onChange={e => updateCrear('precioMembresia', e.target.value)}
                                    className="h-9 text-sm"
                                />
                            </FieldWrapper>
                        </div>

                        <FieldWrapper label="Descripción">
                            <Textarea
                                placeholder="Acceso completo a todos los beneficios MABS."
                                value={formCrear.descripcion}
                                onChange={e => updateCrear('descripcion', e.target.value)}
                                className="text-sm resize-none" rows={2}
                            />
                        </FieldWrapper>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <FieldWrapper
                                label="Tipo de pago"
                                action={
                                    <GovernedButton actionId="membership.payment-types.open"
                                        id="btn-parametrizar-tipo-pago-membresia"
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 shrink-0 px-2 text-xs"
                                        onClick={() => setModalTipoPago(true)}
                                    >
                                        <Plus className="mr-1 h-3 w-3" /> Parametrizar
                                    </GovernedButton>
                                }
                            >
                                <SelectTipoPago
                                    value={formCrear.tipoPagos}
                                    onChange={v => updateCrear('tipoPagos', v)}
                                    options={tiposPago}
                                    loading={loadingOpcionesPago}
                                />
                            </FieldWrapper>
                            <FieldWrapper
                                label="Vigencia del enlace"
                                action={
                                    <GovernedButton actionId="membership.validity.open" type="button" variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-xs" onClick={() => setModalVigencia(true)}>
                                        <Plus className="mr-1 h-3 w-3" /> Parametrizar
                                    </GovernedButton>
                                }
                            >
                                <Select value={formCrear.vigenciaAtribucionId || undefined} onValueChange={v => updateCrear('vigenciaAtribucionId', v)}>
                                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Seleccionar vigencia" /></SelectTrigger>
                                    <SelectContent>
                                        {vigencias.map(v => <SelectItem key={v.id} value={String(v.id)}>{v.nombre} · {v.tipo === 'SIN_LIMITE' ? 'Sin límite' : `${v.valor} ${v.unidad?.toLowerCase()}`}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </FieldWrapper>
                            <FieldWrapper label="Tipo de producto">
                                <SelectTipoProducto
                                    value={formCrear.tipoProducto}
                                    onChange={v => updateCrear('tipoProducto', v)}
                                    options={tiposProducto}
                                />
                            </FieldWrapper>
                            <FieldWrapper label="Método de pago">
                                <SelectMetodoPago
                                    value={formCrear.metodosPagoCodigos}
                                    onChange={v => updateCrear('metodosPagoCodigos', v)}
                                    options={metodosPago}
                                    loading={loadingOpcionesPago}
                                />
                            </FieldWrapper>
                            <FieldWrapper label="Moneda" required>
                                <Select
                                    value={formCrear.monedasId}
                                    onValueChange={v => updateCrear('monedasId', v)}
                                    disabled={loadingMonedas}
                                >
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue placeholder={loadingMonedas ? 'Cargando...' : 'Seleccionar moneda'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {monedas.map(m => (
                                            <SelectItem key={m.id} value={m.id}>{m.monedas}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FieldWrapper>
                            <FieldWrapper label="Regla contable">
                                <Select
                                    value={formCrear.reglaContableCodigo || '__none__'}
                                    onValueChange={v => updateCrear('reglaContableCodigo', v === '__none__' ? '' : v)}
                                    disabled={loadingReglasContables}
                                >
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue placeholder={loadingReglasContables ? 'Cargando...' : 'Seleccionar regla'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__none__">Sin regla contable</SelectItem>
                                        {reglasContables.map(regla => (
                                            <SelectItem key={regla.codigo} value={regla.codigo}>
                                                {regla.nombre} · {regla.codigo}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FieldWrapper>
                        </div>
                            <div className="space-y-2 sm:col-span-2">
                                <Label>Beneficios visibles en el checkout</Label>
                                <p className="text-xs text-muted-foreground">Personaliza hasta cuatro textos. Deja vacio un beneficio para ocultarlo.</p>
                                {[0, 1, 2, 3].map(index => <Input key={index} aria-label={'Beneficio ' + (index + 1)} id={'beneficio-crear-' + index} maxLength={200} placeholder={'Beneficio ' + (index + 1)} value={formCrear.beneficios[index] || ''} onChange={event => {
                                    const valores = Array.from({ length: 4 }, (_, posicion) => formCrear.beneficios[posicion] || '');
                                    valores[index] = event.target.value;
                                    updateCrear('beneficios', valores);
                                }} />)}
                            </div>

                        <MembresiaRenovacionFields id="renovacion-crear" value={formCrear.renovacion} onChange={value => updateCrear('renovacion', value)} tiposPago={tiposPago} reglas={reglasContables} disabled={loadingAccion === 'parametrizar'} />
                        <GovernedButton actionId="membership.prices.create"
                            size="sm"
                            onClick={handleCrearParametrizacion}
                            disabled={!!loadingAccion}
                            className="gap-2"
                        >
                            {loadingAccion === 'parametrizar'
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <Plus className="w-3.5 h-3.5" />
                            }
                            Crear membresía
                        </GovernedButton>
                    </div>

                    <Separator />

                    {/* Sección 3: Tabla de membresías existentes */}
                    <div className="space-y-3">
                        {/* Título + descripción */}
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <ListFilter className="w-3.5 h-3.5 text-primary" />
                                    <p className="text-xs font-semibold text-foreground">
                                        Parametrizaciones existentes
                                    </p>
                                    {membresias.length > 0 && (
                                        <Badge variant="secondary" className="text-[10px]">
                                            {membresias.length}
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Lista de todas las parametrizaciones de precio registradas en el sistema.
                                    Haz click en el ícono de edición para modificar una membresía.
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <WidgetHelpButton
                                    title="¿Cómo gestionar las parametrizaciones?"
                                    description="Consulta las membresías configuradas y mantén actualizados sus datos comerciales."
                                    steps={[
                                        'Revisa nombre, precio, periodicidad, moneda y estado de sincronización con Wompi.',
                                        'Usa Editar para modificar los datos de una membresía existente.',
                                        'Usa Recargar para consultar nuevamente la información más reciente.',
                                    ]}
                                />
                                <GovernedButton actionId="membership.prices.refresh"
                                    type="button"
                                    onClick={cargarMembresias}
                                    disabled={loadingMembresias}
                                    className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                                    title="Recargar tabla"
                                    aria-label="Recargar parametrizaciones"
                                >
                                    {loadingMembresias
                                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        : <RefreshCw className="w-3.5 h-3.5" />
                                    }
                                </GovernedButton>
                            </div>
                        </div>

                        {/* Tabla */}
                        <div className="overflow-x-auto rounded-xl border border-border/50">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="border-b border-border/40 bg-muted/30">
                                        <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                                            Nombre
                                        </th>
                                        <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                                            Precio
                                        </th>
                                        <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">
                                            Tipo de pago
                                        </th>
                                        <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">
                                            Moneda
                                        </th>
                                        <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">
                                            Creación
                                        </th>
                                        <th className="text-center px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                                            Wompi
                                        </th>
                                        <th className="text-center px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                                            Acciones
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/30">
                                    {loadingMembresias ? (
                                        /* Skeleton rows */
                                        Array.from({ length: 2 }).map((_, i) => (
                                            <tr key={i} className="animate-pulse">
                                                {Array.from({ length: 7 }).map((_, j) => (
                                                    <td key={j} className="px-4 py-3">
                                                        <div className="h-4 rounded bg-muted/50" />
                                                    </td>
                                                ))}
                                            </tr>
                                        ))
                                    ) : membresias.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="px-4 py-10 text-center">
                                                <div className="flex flex-col items-center gap-2">
                                                    <DollarSign className="w-7 h-7 text-muted-foreground/30" />
                                                    <span className="text-xs text-muted-foreground">
                                                        No hay parametrizaciones registradas aún.
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        membresias.map(m => {
                                            const monedaLabel = m.monedaLabel;
                                            return (
                                                <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                                                    <td className="px-4 py-3 font-medium text-foreground max-w-[180px]">
                                                        <span className="truncate block" title={m.nombreMembresia}>
                                                            {m.nombreMembresia}
                                                        </span>
                                                        {m.esPrecioDefault && (
                                                            <Badge variant="outline" className="text-[10px] mt-0.5 py-0">
                                                                Default
                                                            </Badge>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 font-mono font-medium text-foreground whitespace-nowrap">
                                                        {fmt(m.precioMembresia)}
                                                    </td>
                                                    <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">
                                                        {m.tipoPagos || '—'}
                                                    </td>
                                                    <td className="px-4 py-3 hidden md:table-cell">
                                                        {monedaLabel ? (
                                                            <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-bold">
                                                                {monedaLabel}
                                                            </span>
                                                        ) : '—'}
                                                    </td>
                                                    <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell whitespace-nowrap">
                                                        {fmtFecha(m.creacionDate)}
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        {m.esPrecioDefault ? (
                                                            <span className="inline-flex items-center gap-1 text-success dark:text-success">
                                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                                <span className="text-[11px] font-medium">Sincronizado</span>
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                                                                <XCircle className="w-3.5 h-3.5" />
                                                                <span className="text-[11px]">No sincronizado</span>
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <GovernedButton actionId="membership.prices.view" type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={'Ver detalle de ' + m.nombreMembresia} title="Ver todos los datos" onClick={() => setDetalleVisibleId(m.id)}><Eye className="h-4 w-4" /></GovernedButton>
                                                        <GovernedButton actionId="membership.prices.sync"
                                                            disabled={Boolean(loadingAccion)}
                                                            onClick={() => cambiarSincronizacion(m)}
                                                            className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] disabled:opacity-50"
                                                        >
                                                            <RefreshCw className="w-3.5 h-3.5" />
                                                            {m.esPrecioDefault ? 'Desactivar Wompi' : 'Sincronizar Wompi'}
                                                        </GovernedButton>
                                                        <GovernedButton actionId="membership.prices.edit"
                                                            disabled={Boolean(loadingAccion)}
                                                            onClick={() => abrirEditar(m)}
                                                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                                                            title="Editar membresía"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                            Editar
                                                        </GovernedButton>
                                                        <GovernedButton actionId="membership.prices.delete" variant="ghost" size="sm" className="gap-1 text-xs text-destructive" disabled={m.esPrecioDefault || Boolean(loadingAccion)} onClick={() => void eliminarParametrizacion(m)}>
                                                            <Trash2 className="h-3.5 w-3.5" />Eliminar parametrizacion
                                                        </GovernedButton>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <MembresiaDetalleDialog id={detalleVisibleId} onClose={() => setDetalleVisibleId(null)} tiposPago={tiposPago} tiposProducto={tiposProducto} metodosPago={metodosPago} />

            {/* Modal de edición */}
            <Dialog open={modalAbierto} onOpenChange={value => { if (!value) cerrarEdicion(); }}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-sm">
                            <Pencil className="w-4 h-4 text-primary" />
                            Editar parametrización
                        </DialogTitle>
                    </DialogHeader>

                    {cargandoDetalle && <p role="status" className="flex items-center gap-2 py-6 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Cargando datos de la membresia...</p>}
                    {errorDetalle && <p role="alert" className="text-sm text-destructive">{errorDetalle}</p>}
                    {detalleEdicion && <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Badge variant="outline">{detalleEdicion.esPrecioDefault ? 'Sincronizada con Wompi' : 'Sin sincronizar con Wompi'}</Badge><span>Creada: {fmtFecha(detalleEdicion.creacionDate)}</span></div>}
                    {detalleEdicion && <fieldset disabled={loadingEditar} className="space-y-4 py-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FieldWrapper label="Nombre de la membresía" required>
                                <Input
                                    placeholder="Membresía Premium Plus"
                                    value={formEditar.nombreMembresia}
                                    onChange={e => updateEditar('nombreMembresia', e.target.value)}
                                    className="h-9 text-sm"
                                />
                            </FieldWrapper>
                            <FieldWrapper label="Precio" required>
                                <Input
                                    type="number" min={1}
                                    placeholder="2500"
                                    value={formEditar.precioMembresia}
                                    onChange={e => updateEditar('precioMembresia', e.target.value)}
                                    className="h-9 text-sm"
                                />
                            </FieldWrapper>
                        </div>

                        <FieldWrapper label="Descripción">
                            <Textarea
                                placeholder="Descripción de la membresía."
                                value={formEditar.descripcion}
                                onChange={e => updateEditar('descripcion', e.target.value)}
                                className="text-sm resize-none" rows={2}
                            />
                        </FieldWrapper>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <FieldWrapper label="Tipo de pago">
                                <SelectTipoPago
                                    value={formEditar.tipoPagos}
                                    onChange={v => updateEditar('tipoPagos', v)}
                                    options={tiposPago}
                                    loading={loadingOpcionesPago}
                                />
                            </FieldWrapper>
                            <FieldWrapper label="Vigencia del enlace">
                                <Select value={formEditar.vigenciaAtribucionId || '__none__'} onValueChange={v => updateEditar('vigenciaAtribucionId', v)}>
                                    <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Seleccionar vigencia" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__none__" disabled>Sin vigencia guardada</SelectItem>
                                        {formEditar.vigenciaAtribucionId && !vigencias.some(v => String(v.id) === formEditar.vigenciaAtribucionId) && <SelectItem value={formEditar.vigenciaAtribucionId}>{detalleEdicion.vigenciaAtribucionLabel || 'Vigencia guardada'}</SelectItem>}
                                        {vigencias.map(v => <SelectItem key={v.id} value={String(v.id)}>{v.nombre} · {v.tipo === 'SIN_LIMITE' ? 'Sin límite' : `${v.valor} ${v.unidad?.toLowerCase()}`}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </FieldWrapper>
                            <FieldWrapper label="Tipo de producto">
                                <SelectTipoProducto
                                    value={formEditar.tipoProducto}
                                    onChange={v => updateEditar('tipoProducto', v)}
                                    options={tiposProducto}
                                />
                            </FieldWrapper>
                            <FieldWrapper label="Método de pago">
                                <SelectMetodoPago
                                    value={formEditar.metodosPagoCodigos}
                                    onChange={v => updateEditar('metodosPagoCodigos', v)}
                                    options={metodosPago}
                                    loading={loadingOpcionesPago}
                                />
                            </FieldWrapper>
                            <FieldWrapper label="Moneda" required>
                                <Select
                                    value={formEditar.monedasId}
                                    onValueChange={v => updateEditar('monedasId', v)}
                                    disabled={loadingMonedas}
                                >
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue placeholder="Seleccionar moneda" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {formEditar.monedasId && !monedas.some(m => m.id === formEditar.monedasId) && <SelectItem value={formEditar.monedasId}>{detalleEdicion.monedaLabel || 'Moneda guardada'}</SelectItem>}
                                        {monedas.map(m => (
                                            <SelectItem key={m.id} value={m.id}>{m.monedas}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FieldWrapper>
                            <FieldWrapper label="Regla contable">
                                <Select
                                    value={formEditar.reglaContableCodigo || '__none__'}
                                    onValueChange={v => updateEditar('reglaContableCodigo', v === '__none__' ? '' : v)}
                                    disabled={loadingReglasContables}
                                >
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue placeholder={loadingReglasContables ? 'Cargando...' : 'Seleccionar regla'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__none__">Sin regla contable</SelectItem>
                                        {formEditar.reglaContableCodigo && !reglasContables.some(regla => regla.codigo === formEditar.reglaContableCodigo) && <SelectItem value={formEditar.reglaContableCodigo}>{detalleEdicion.reglaContableLabel || formEditar.reglaContableCodigo} (guardada)</SelectItem>}
                                        {reglasContables.map(regla => (
                                            <SelectItem key={regla.codigo} value={regla.codigo}>
                                                {regla.nombre} · {regla.codigo}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </FieldWrapper>
                        </div>
                            <div className="space-y-2 sm:col-span-2">
                                <Label>Beneficios visibles en el checkout</Label>
                                <p className="text-xs text-muted-foreground">Personaliza hasta cuatro textos. Deja vacio un beneficio para ocultarlo.</p>
                                {[0, 1, 2, 3].map(index => <Input key={index} aria-label={'Beneficio ' + (index + 1)} id={'beneficio-editar-' + index} maxLength={200} placeholder={'Beneficio ' + (index + 1)} value={formEditar.beneficios[index] || ''} onChange={event => {
                                    const valores = Array.from({ length: 4 }, (_, posicion) => formEditar.beneficios[posicion] || '');
                                    valores[index] = event.target.value;
                                    updateEditar('beneficios', valores);
                                }} />)}
                            </div>
                            <MembresiaRenovacionFields id="renovacion-editar" value={formEditar.renovacion} onChange={value => updateEditar('renovacion', value)} tiposPago={tiposPago} reglas={reglasContables} disabled={loadingEditar} />
                    </fieldset>}

                    <DialogFooter className="gap-2 pt-2">
                        <GovernedButton actionId="membership.edit.cancel"
                            variant="ghost" size="sm"
                            onClick={cerrarEdicion}
                            disabled={loadingEditar}
                        >
                            Cancelar
                        </GovernedButton>
                        <GovernedButton actionId="membership.prices.save"
                            size="sm"
                            onClick={handleGuardarEdicion}
                            disabled={loadingEditar || cargandoDetalle || !formOriginal}
                            className="gap-2"
                        >
                            {loadingEditar
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <RefreshCw className="w-3.5 h-3.5" />
                            }
                            Guardar cambios
                        </GovernedButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={modalVigencia} onOpenChange={setModalVigencia}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader><DialogTitle>Catálogo de vigencias de enlaces</DialogTitle></DialogHeader>
                    <p className="text-xs text-muted-foreground">La vigencia comienza cuando se abre el enlace. Sin límite conserva la atribución hasta completar la venta.</p>
                    <FieldWrapper label="Nombre" required>
                        <Input value={vigenciaDraft.nombre} onChange={e => setVigenciaDraft(p => ({ ...p, nombre: e.target.value }))} placeholder="24 horas" />
                    </FieldWrapper>
                    <div className="grid grid-cols-3 gap-3">
                        <FieldWrapper label="Tipo">
                            <Select value={vigenciaDraft.tipo} onValueChange={(tipo: 'CON_LIMITE' | 'SIN_LIMITE') => setVigenciaDraft(p => ({ ...p, tipo }))}>
                                <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="CON_LIMITE">Con límite</SelectItem><SelectItem value="SIN_LIMITE">Sin límite</SelectItem></SelectContent>
                            </Select>
                        </FieldWrapper>
                        {vigenciaDraft.tipo === 'CON_LIMITE' && <>
                            <FieldWrapper label="Tiempo"><Input type="number" min={1} value={vigenciaDraft.valor} onChange={e => setVigenciaDraft(p => ({ ...p, valor: e.target.value }))} /></FieldWrapper>
                            <FieldWrapper label="Unidad">
                                <Select value={vigenciaDraft.unidad} onValueChange={(unidad: 'MINUTOS' | 'HORAS' | 'DIAS') => setVigenciaDraft(p => ({ ...p, unidad }))}>
                                    <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MINUTOS">Minutos</SelectItem><SelectItem value="HORAS">Horas</SelectItem><SelectItem value="DIAS">Días</SelectItem></SelectContent>
                                </Select>
                            </FieldWrapper>
                        </>}
                    </div>
                    <div className="space-y-2 rounded-md border p-3 text-xs">
                        {vigencias.length === 0 ? 'No hay vigencias parametrizadas.' : vigencias.map(v => (
                            <div key={v.id} className={`flex items-center justify-between gap-2 ${String(v.id) === vigenciaEditandoId ? 'font-semibold' : ''}`}>
                                <span className="truncate">{v.nombre}</span>
                                <div className="flex items-center gap-1">
                                    <Badge variant="secondary">{v.tipo === 'SIN_LIMITE' ? 'Sin límite' : `${v.valor} ${v.unidad?.toLowerCase()}`}</Badge>
                                    {v.editable !== false && <>
                                        <GovernedButton actionId="membership.validity.edit" type="button" variant="ghost" size="sm" className="h-6 w-6 p-0" title="Editar vigencia" onClick={() => editarVigencia(v)}>
                                            <Pencil className="w-3.5 h-3.5" />
                                        </GovernedButton>
                                        <GovernedButton actionId="membership.validity.delete" type="button" variant="ghost" size="sm" className="h-6 w-6 p-0 text-destructive" title="Eliminar vigencia" onClick={() => void eliminarVigencia(v)}>
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </GovernedButton>
                                    </>}
                                </div>
                            </div>
                        ))}
                    </div>
                    <DialogFooter>
                        {vigenciaEditandoId && <GovernedButton actionId="membership.validity.close" variant="ghost" onClick={cancelarEdicionVigencia}>Cancelar edición</GovernedButton>}
                        <GovernedButton actionId="membership.validity.close" variant="outline" onClick={() => { cancelarEdicionVigencia(); setModalVigencia(false); }}>Cerrar</GovernedButton>
                        <GovernedButton actionId="membership.validity.save" onClick={() => void guardarVigencia()}>{vigenciaEditandoId ? 'Actualizar vigencia' : 'Guardar vigencia'}</GovernedButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={modalTipoPago} onOpenChange={setModalTipoPago}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Parametrizar tipos de pago</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <FieldWrapper label="Nombre" required>
                            <Input
                                value={tipoPagoDraft.nombre}
                                onChange={e => setTipoPagoDraft(p => ({ ...p, nombre: e.target.value }))}
                                placeholder="Ej: Mensual"
                            />
                        </FieldWrapper>
                        <FieldWrapper label="Descripción">
                            <Input
                                value={tipoPagoDraft.descripcion || ''}
                                onChange={e => setTipoPagoDraft(p => ({ ...p, descripcion: e.target.value }))}
                            />
                        </FieldWrapper>
                        <FieldWrapper
                            label="Duración de vigencia"
                            hint="opcional"
                        >
                            <div className="flex flex-wrap gap-1.5">
                                {PRESETS_DURACION_PAGO.map(preset => (
                                    <GovernedButton actionId="membership.payment-types.refresh"
                                        type="button"
                                        key={preset.label}
                                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${tipoPagoDraft.duracionHoras === preset.horas
                                            ? 'border-primary bg-primary/10 text-primary'
                                            : 'border-border text-muted-foreground hover:bg-muted'
                                            }`}
                                        onClick={() => {
                                            setTipoPagoDraft(p => ({ ...p, duracionHoras: preset.horas }));
                                            setDuracionUnidad(preset.horas % 24 === 0 && preset.horas > 24 ? 'DIAS' : 'HORAS');
                                        }}
                                    >
                                        {preset.label} · {preset.horas % 24 === 0 ? `${preset.horas / 24} d` : `${preset.horas} h`}
                                    </GovernedButton>
                                ))}
                            </div>
                            <div className="mt-2 flex items-center gap-2">
                                <Input
                                    type="number"
                                    min={0}
                                    step="any"
                                    placeholder="Cantidad"
                                    value={
                                        tipoPagoDraft.duracionHoras
                                            ? String(duracionUnidad === 'DIAS' ? tipoPagoDraft.duracionHoras / 24 : tipoPagoDraft.duracionHoras)
                                            : ''
                                    }
                                    onChange={e => {
                                        const valor = e.target.value === '' ? null : Number(e.target.value);
                                        setTipoPagoDraft(p => ({
                                            ...p,
                                            duracionHoras: valor === null || !Number.isFinite(valor)
                                                ? null
                                                : (duracionUnidad === 'DIAS' ? valor * 24 : valor),
                                        }));
                                    }}
                                    className="h-9 text-sm"
                                />
                                <Select value={duracionUnidad} onValueChange={v => setDuracionUnidad(v as 'HORAS' | 'DIAS')}>
                                    <SelectTrigger className="h-9 w-28 shrink-0 text-sm">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="HORAS">Horas</SelectItem>
                                        <SelectItem value="DIAS">Días</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                {formatearDuracion(tipoPagoDraft.duracionHoras)} · define cada cuánto vence una membresía con este tipo de pago.
                            </p>
                        </FieldWrapper>
                        <div className="space-y-2">
                            {tiposPago.map(tipo => (
                                <div
                                    key={tipo.codigo}
                                    className="flex w-full items-center gap-2 rounded-md border p-2 text-sm"
                                >
                                    <GovernedButton actionId="membership.payment-types.edit"
                                        type="button"
                                        className="flex flex-1 items-center justify-between text-left"
                                        onClick={() => {
                                            setTipoPagoDraft(tipo);
                                            setDuracionUnidad(tipo.duracionHoras && tipo.duracionHoras % 24 === 0 ? 'DIAS' : 'HORAS');
                                        }}
                                    >
                                        <span className="flex flex-col">
                                            <span>{tipo.nombre}</span>
                                            <span className="text-[11px] text-muted-foreground">{formatearDuracion(tipo.duracionHoras)}</span>
                                        </span>
                                        <Badge variant={tipo.estado === false ? 'secondary' : 'outline'}>
                                            {tipo.estado === false ? 'Inactivo' : 'Activo'}
                                        </Badge>
                                    </GovernedButton>
                                    <GovernedButton actionId="membership.payment-types.delete"
                                        type="button"
                                        title={`Eliminar ${tipo.nombre}`}
                                        aria-label={`Eliminar ${tipo.nombre}`}
                                        disabled={eliminandoTipoPagoCodigo === tipo.codigo}
                                        className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                                        onClick={() => void eliminarTipoPago(tipo)}
                                    >
                                        {eliminandoTipoPagoCodigo === tipo.codigo
                                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            : <Trash2 className="h-3.5 w-3.5" />
                                        }
                                    </GovernedButton>
                                </div>
                            ))}
                        </div>
                    </div>
                    <DialogFooter>
                        <GovernedButton actionId="membership.payment-types.close" id="btn-cerrar-parametrizacion-tipo-pago" variant="outline" onClick={() => setModalTipoPago(false)}>Cerrar</GovernedButton>
                        <GovernedButton actionId="membership.payment-types.save" id="btn-guardar-tipo-pago-membresia" onClick={() => void guardarTipoPago()} disabled={guardandoTipoPago}>
                            {guardandoTipoPago && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Guardar tipo
                        </GovernedButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

function FieldWrapper({
    label, required, hint, action, children,
}: {
    label: string; required?: boolean; hint?: string; action?: React.ReactNode; children: React.ReactNode;
}) {
    return (
        <div className="min-w-0 space-y-1.5">
            {/* La acción (p. ej. "Parametrizar…") va en la fila de la etiqueta para que todos los selectores queden alineados. */}
            <div className="flex min-h-6 items-center justify-between gap-2">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1">
                    {label}
                    {required && <span className="text-destructive">*</span>}
                    {hint && (
                        <Badge variant="outline" className="text-[10px] font-normal ml-1 py-0">
                            {hint}
                        </Badge>
                    )}
                </Label>
                {action}
            </div>
            {children}
        </div>
    );
}

function WidgetHelpButton({
    title,
    description,
    steps,
}: {
    title: string;
    description: string;
    steps: string[];
}) {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <GovernedButton actionId="membership.help"
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 shrink-0 gap-1.5 px-2.5 text-xs"
                    aria-label={`Ayuda: ${title}`}
                >
                    <CircleHelp className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Ayuda</span>
                </GovernedButton>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
                <PopoverHeader>
                    <PopoverTitle className="text-sm">{title}</PopoverTitle>
                        <div className="space-y-3 pt-1 text-xs leading-relaxed text-muted-foreground">
                            <p>{description}</p>
                            <ol className="list-decimal space-y-1.5 pl-4">
                                {steps.map(step => <li key={step}>{step}</li>)}
                            </ol>
                        </div>
                </PopoverHeader>
            </PopoverContent>
        </Popover>
    );
}

function SelectTipoPago({
    value,
    onChange,
    options,
    loading,
}: {
    value: string;
    onChange: (v: string) => void;
    options: TipoPagoOption[];
    loading: boolean;
}) {
    const seleccion = opcionesConValorGuardado(options.map(tipo => ({ value: tipo.codigo, label: tipo.nombre, aliases: [tipo.nombre] })), value);
    return (
        <Select
            value={seleccion.value || '__none__'}
            onValueChange={v => onChange(v === '__none__' ? '' : v)}
            disabled={loading}
        >
            <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder={loading ? 'Cargando...' : 'Seleccionar tipo'} />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="__none__">Sin tipo de pago</SelectItem>
                {seleccion.options.map(tipo => <SelectItem key={tipo.value} value={tipo.value}>{tipo.label}</SelectItem>)}
            </SelectContent>
        </Select>
    );
}

function SelectTipoProducto({
    value,
    onChange,
    options,
}: {
    value: string;
    onChange: (v: string) => void;
    options: BackendTipoProducto[];
}) {
    const seleccion = opcionesConValorGuardado(options.map(tipo => ({ value: tipo.nombre, label: tipo.nombre, aliases: [tipo.codigo] })), value);
    return (
        <Select value={seleccion.value || '__none__'} onValueChange={v => onChange(v === '__none__' ? '' : v)}>
            <SelectTrigger id="select-tipo-producto-membresia" className="h-9 text-sm">
                <SelectValue placeholder="Seleccionar tipo" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="__none__">Sin tipo de producto</SelectItem>
                {seleccion.options.map(tipo => <SelectItem key={tipo.value} value={tipo.value}>{tipo.label}</SelectItem>)}
            </SelectContent>
        </Select>
    );
}

function SelectMetodoPago({
    value,
    onChange,
    options,
    loading,
}: {
    value: string[];
    onChange: (v: string[]) => void;
    options: MetodoPagoOption[];
    loading: boolean;
}) {
    const opcionesVisibles = [...options, ...value.filter(codigo => !options.some(metodo => metodo.codigo === codigo)).map(codigo => ({ codigo, nombre: codigo + ' (guardado)' }))];
    const seleccionados = new Set(value);
    const etiqueta = value.length === 0
        ? 'Sin método de pago'
        : value.length === 1
            ? opcionesVisibles.find((metodo) => metodo.codigo === value[0])?.nombre || value[0]
            : `${value.length} métodos seleccionados`;
    const alternar = (codigo: string) => onChange(
        seleccionados.has(codigo)
            ? value.filter((actual) => actual !== codigo)
            : [...value, codigo]
    );

    return (
        <Popover>
            <PopoverTrigger asChild>
                <GovernedButton actionId="membership.payment-methods.open" type="button" variant="outline" role="combobox" disabled={loading} className="h-9 w-full justify-between px-3 text-sm font-normal">
                    <span className="truncate">{loading ? 'Cargando...' : etiqueta}</span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </GovernedButton>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-1">
                <GovernedButton actionId="membership.payment-methods.clear" type="button" variant="ghost" size="sm" className="w-full justify-start" onClick={() => onChange([])}>
                    <Check className={`mr-2 h-4 w-4 ${value.length === 0 ? 'opacity-100' : 'opacity-0'}`} />
                    Sin método de pago
                </GovernedButton>
                {opcionesVisibles.map((metodo) => (
                    <GovernedButton actionId="membership.payment-methods.select" key={metodo.codigo} type="button" variant="ghost" size="sm" className="w-full justify-start" onClick={() => alternar(metodo.codigo)}>
                        <Check className={`mr-2 h-4 w-4 ${seleccionados.has(metodo.codigo) ? 'opacity-100' : 'opacity-0'}`} />
                        <span className="truncate">{metodo.nombre}</span>
                    </GovernedButton>
                ))}
            </PopoverContent>
        </Popover>
    );
}
