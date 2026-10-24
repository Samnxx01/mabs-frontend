import AlcanceGeneracionesButton from '../components/AlcanceGeneracionesButton';
import { useState, useEffect, useCallback, useRef } from 'react';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import { toast } from 'react-toastify';
import { apiFetch } from '@/app/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import {
    Loader2, Plus, RefreshCw, AlertCircle, Pencil, Trash2, GitBranch, Percent, Users, Download, Upload,
} from 'lucide-react';
import { GovernedButton, MULTILEVEL_ACTION_IDS } from '@/app/presentation/actions';
import AlcanceTenantsMultinivelDialog from './AlcanceTenantsMultinivelDialog';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import DataTable from '@/app/presentation/components/admin/DataTable';
import { useNivelesReferidoRealtime } from '@/app/realtime/useNivelesReferidoRealtime';
import { useEstadoSocket } from '@/app/realtime/useEstadoSocket';

// ─── Types ────────────────────────────────────────────────────────────────────

interface NivelGeneracion {
    iud: string;
    _id?: string;
    id?: string;
    NombreLevel: string;
    GeneracionLevel: number;
    porcentaje: number; // stored as decimal: 0.25 = 25%
}

const normalizeNivelGeneracion = (row: NivelGeneracion): NivelGeneracion => {
    const id = adminEntityId(row);
    return id ? { ...row, iud: id } : row;
};

interface EditarForm {
    NombreLevel: string;
    porcentaje: string; // input as human-readable %, e.g. "25"
}

// ─── Constants ────────────────────────────────────────────────────────────────

const INITIAL_EDITAR: EditarForm = { NombreLevel: '', porcentaje: '' };

// El texto usa siempre `text-foreground` (COLOR_TEXT de la paleta): success/info/warning son colores de
// FONDO de la paleta, y como texto sobre su propio tinte quedaban ilegibles con paletas personalizadas.
const GEN_BADGE: Record<number, string> = {
    0: 'bg-muted text-foreground border border-foreground/20',
    1: 'bg-success/40 text-foreground border border-foreground/20',
    2: 'bg-info/60 text-foreground border border-foreground/20',
    3: 'bg-warning/50 text-foreground border border-foreground/20',
    4: 'bg-secondary/60 text-foreground border border-foreground/20',
};

const GEN_DOT: Record<number, string> = {
    0: 'bg-muted-foreground',
    1: 'bg-success',
    2: 'bg-info',
    3: 'bg-info',
    4: 'bg-warning',
};

const GEN_ROL: Record<number, string> = {
    0: 'Ra\u00edz',
    1: 'Referidor directo',
    2: 'Nivel 2',
    3: 'Nivel 3',
    4: 'Nivel 4 · máximo',
};

const fmtPct = (p: number) => {
    const v = p * 100;
    return `${v % 1 === 0 ? v : v.toFixed(1)}%`;
};

// ─── Component ────────────────────────────────────────────────────────────────

export type AlcanceMultinivel = 'VER' | 'EDITAR' | 'TOTAL';

interface Props {
    /** 'SUPER_ADMIN' → crear + editar + eliminar. 'TENANT_GLOBAL' → depende de `alcance`. */
    scope?: 'SUPER_ADMIN' | 'TENANT_GLOBAL';
    /** Alcance que el SuperAdmin le dio al TenantGlobal (solo aplica con scope 'TENANT_GLOBAL'). Por defecto VER. */
    alcance?: AlcanceMultinivel;
    /** Tenant al que pertenecen los niveles. Sin ninguno = niveles globales; el backend prioriza el scope del JWT. */
    tenantSuperAdminId?: string | null;
    tenantGlobalId?: string | null;
    /** Tras guardar el alcance de los tenants (para que el padre recargue el del tenant activo). */
    onAlcanceGuardado?: () => void;
    /** Nombre del tenant cuyos niveles se ven (para el archivo exportado y el aviso al importar). */
    tenantLabel?: string | null;
}

const FORMATO_ARCHIVO = 'mabs-niveles-referido';

interface FilaImportada { GeneracionLevel: number; NombreLevel: string; porcentaje: number }

type OrigenNiveles = 'TENANT_GLOBAL' | 'TENANT_SUPERADMIN' | 'GLOBAL';

const ORIGEN_LABEL: Record<OrigenNiveles, string> = {
    TENANT_GLOBAL: 'Niveles propios del TenantGlobal',
    TENANT_SUPERADMIN: 'Niveles propios del TenantSuperAdmin',
    GLOBAL: 'Niveles globales',
};

export default function ParametrizacionGenyProcent({
    scope = 'SUPER_ADMIN',
    alcance = 'VER',
    tenantSuperAdminId = null,
    tenantGlobalId = null,
    onAlcanceGuardado,
    tenantLabel = null,
}: Props) {
    const [alcanceDialogOpen, setAlcanceDialogOpen] = useState(false);
    const inputImportRef = useRef<HTMLInputElement>(null);
    const [pagina, setPagina] = useState(1);
    const [filasPorPagina, setFilasPorPagina] = useState(5);
    const estadoSocket = useEstadoSocket();
    const [ultimaActualizacion, setUltimaActualizacion] = useState<Date | null>(null);
    const [ultimoAvisoRecibido, setUltimoAvisoRecibido] = useState<Date | null>(null);
    const [importPendiente, setImportPendiente] = useState<{ archivo: string; filas: FilaImportada[] } | null>(null);
    const [importando, setImportando] = useState(false);
    const [importTerminado, setImportTerminado] = useState<{ creados: number; actualizados: number; destino: string } | null>(null);
    // SuperAdmin de quien carga el archivo (lo informa el backend): destino por defecto al importar sin tenant elegido.
    const [saActorId, setSaActorId] = useState<string | null>(null);
    const [destinoImport, setDestinoImport] = useState<'MI_SA' | 'GLOBAL'>('MI_SA');
    const [origen, setOrigen] = useState<OrigenNiveles>('GLOBAL');
    const [propios, setPropios] = useState(true);
    // Tope de generaciones: lo define la política NIVELES_GENERACION del rol del usuario (null = sin tope).
    const [maxGeneracion, setMaxGeneracion] = useState<number | null>(null);
    const [politicaNiveles, setPoliticaNiveles] = useState<string | null>(null);
    // «Crear GenN» pide siempre el porcentaje: no hay valores por defecto.
    const [crearAbierto, setCrearAbierto] = useState(false);
    const [pctCrear, setPctCrear] = useState('');
    const [puedeAgregarGeneracion, setPuedeAgregarGeneracion] = useState(false);
    const [esDiosRaiz, setEsDiosRaiz] = useState(false);
    const [personalizando, setPersonalizando] = useState(false);
    const conAlcanceTenant = Boolean(tenantSuperAdminId || tenantGlobalId);
    const alcanceBody = {
        ...(tenantSuperAdminId ? { tenantSuperAdminId } : {}),
        ...(tenantGlobalId ? { tenantGlobalId } : {}),
    };
    const alcanceEfectivo: AlcanceMultinivel = scope === 'SUPER_ADMIN' ? 'TOTAL' : alcance;
    // Los niveles heredados (de otro alcance) no se editan en sitio: primero se personalizan.
    const heredadosDeOtroAlcance = !propios && (conAlcanceTenant || scope === 'TENANT_GLOBAL');
    const puedeEditar = alcanceEfectivo !== 'VER' && !heredadosDeOtroAlcance;
    const puedeCrearEliminar = alcanceEfectivo === 'TOTAL' && !heredadosDeOtroAlcance;
    const puedePersonalizar = alcanceEfectivo !== 'VER' && heredadosDeOtroAlcance;
    // Importar es la excepción: solo DIOS raíz (el backend lo valida de nuevo) y con alcance para crear niveles.
    const puedeImportar = esDiosRaiz && puedeCrearEliminar;
    const [niveles, setNiveles] = useState<NivelGeneracion[]>([]);
    const [loading, setLoading] = useState(false);
    const [creando, setCreando] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Edit modal
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [formEditar, setFormEditar] = useState<EditarForm>(INITIAL_EDITAR);
    const [loadingEditar, setLoadingEditar] = useState(false);

    // Delete
    const [eliminandoId, setEliminandoId] = useState<string | null>(null);

    // ── Helpers ────────────────────────────────────────────────────────────────

    const mostrarError = (texto: string) => {
        toast.error(texto);
        setErrorMsg(texto);
        setTimeout(() => setErrorMsg(null), 5000);
    };

    // ── Data ──────────────────────────────────────────────────────────────────

    const cargarNiveles = useCallback(async () => {
        setLoading(true);
        try {
            const qs = new URLSearchParams();
            if (tenantSuperAdminId) qs.set('tenantSuperAdminId', tenantSuperAdminId);
            if (tenantGlobalId) qs.set('tenantGlobalId', tenantGlobalId);
            const res = await apiFetch(`/api/referido/listar/comisiones${qs.toString() ? `?${qs}` : ''}`, { method: 'GET' });
            const lista: NivelGeneracion[] = Array.isArray(res?.data)
                ? res.data.map(normalizeNivelGeneracion)
                : [];
            setNiveles(lista.sort((a, b) => a.GeneracionLevel - b.GeneracionLevel));
            setOrigen((res?.alcance as OrigenNiveles) ?? 'GLOBAL');
            setPropios(res?.propios !== false);
            setEsDiosRaiz(res?.capacidades?.esDiosRaiz === true);
            setPuedeAgregarGeneracion(res?.capacidades?.puedeAgregarGeneracion === true);
            setSaActorId(res?.capacidades?.tenantSuperAdminId ?? null);
            const tope = res?.capacidades?.maxGeneracion;
            setMaxGeneracion(tope === null || tope === undefined ? null : Number(tope));
            setPoliticaNiveles(res?.capacidades?.politicaNiveles ?? null);
        } catch (err: any) {
            mostrarError(err.message || 'Error al cargar niveles.');
        } finally {
            setLoading(false);
            setUltimaActualizacion(new Date());
        }
    }, [tenantSuperAdminId, tenantGlobalId]);

    useEffect(() => {
        cargarNiveles();
    }, [cargarNiveles]);

    // Tiempo real: otro usuario creó/editó/eliminó niveles (o los personalizó) → se vuelve a consultar con mi JWT.
    useNivelesReferidoRealtime(() => {
        setUltimoAvisoRecibido(new Date());
        return cargarNiveles();
    }, ['niveles']);

    // Respaldo: un cambio hecho directo en la base de datos o con el socket caído no emite aviso en tiempo real.
    // Se vuelve a consultar al recuperar la conexión, al volver a la pestaña y, sin socket, cada 20 s con la pestaña visible.
    const estadoPrevioRef = useRef(estadoSocket);
    useEffect(() => {
        if (estadoPrevioRef.current !== 'connected' && estadoSocket === 'connected') void cargarNiveles();
        estadoPrevioRef.current = estadoSocket;
    }, [estadoSocket, cargarNiveles]);
    useEffect(() => {
        const alVolver = (): void => { if (document.visibilityState === 'visible') void cargarNiveles(); };
        document.addEventListener('visibilitychange', alVolver);
        const intervalo = estadoSocket === 'connected'
            ? undefined
            : setInterval(() => { if (document.visibilityState === 'visible') void cargarNiveles(); }, 20_000);
        return () => {
            document.removeEventListener('visibilitychange', alVolver);
            if (intervalo) clearInterval(intervalo);
        };
    }, [estadoSocket, cargarNiveles]);

    // ── CRUD ──────────────────────────────────────────────────────────────────

    const abrirCrear = () => {
        // Gen0 (raíz) siempre es 0 %: no pide porcentaje. Las demás generaciones lo exigen.
        if (niveles.length === 0) { void handleCrear(); return; }
        setPctCrear('');
        setCrearAbierto(true);
    };

    const handleCrear = async () => {
        const esRaiz = niveles.length === 0;
        const pct = pctCrear.trim() === '' ? NaN : Number(pctCrear.replace(',', '.'));
        if (!esRaiz && (!Number.isFinite(pct) || pct < 0 || pct > 100)) {
            toast.error('Indica el porcentaje de la generación (entre 0 y 100).');
            return;
        }
        setCreando(true);
        try {
            await apiFetch('/api/referido/comisiones', {
                method: 'POST',
                body: {
                    NombreLevel: `Gen${niveles.length}`,
                    ...(esRaiz ? {} : { porcentaje: pct / 100 }), // al backend va como decimal: 0.25 = 25%
                    ...alcanceBody,
                },
            });
            toast.success(`Nivel Gen${niveles.length} creado correctamente.`);
            setCrearAbierto(false);
            await cargarNiveles();
        } catch (err: any) {
            mostrarError(err.message || 'Error al crear nivel.');
        } finally {
            setCreando(false);
        }
    };

    // Copia los niveles heredados al tenant elegido para poder editarlos sin afectar a los demás.
    const handlePersonalizar = async () => {
        setPersonalizando(true);
        try {
            await apiFetch('/api/referido/comisiones/personalizar', { method: 'POST', body: alcanceBody });
            toast.success('Niveles propios creados. Ya puedes editarlos.');
            await cargarNiveles();
        } catch (err: any) {
            mostrarError(err.message || 'Error al personalizar niveles.');
        } finally {
            setPersonalizando(false);
        }
    };

    // ── Exportar / importar ───────────────────────────────────────────────────

    const handleExportar = () => {
        const payload = {
            formato: FORMATO_ARCHIVO,
            version: 1,
            exportadoEn: new Date().toISOString(),
            alcance: { tipo: origen, tenant: tenantLabel ?? 'Global' },
            niveles: niveles.map((n) => ({
                GeneracionLevel: n.GeneracionLevel,
                NombreLevel: n.NombreLevel,
                porcentaje: n.porcentaje, // decimal: 0.25 = 25%
            })),
        };
        const nombre = (tenantLabel ?? 'global').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'global';
        const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `niveles-multinivel-${nombre}-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Niveles exportados.');
    };

    const handleArchivoSeleccionado = async (evento: React.ChangeEvent<HTMLInputElement>) => {
        const archivo = evento.target.files?.[0];
        evento.target.value = ''; // permite volver a elegir el mismo archivo
        if (!archivo) return;
        try {
            const json = JSON.parse(await archivo.text());
            const lista: unknown = Array.isArray(json) ? json : json?.niveles;
            if (!Array.isArray(lista) || lista.length === 0) throw new Error('El archivo no contiene niveles.');
            const filas: FilaImportada[] = lista.map((fila: any, i: number) => {
                const gen = Number(fila?.GeneracionLevel);
                const pct = Number(fila?.porcentaje);
                if (!Number.isInteger(gen) || gen < 0) throw new Error(`Fila ${i + 1}: GeneracionLevel inválido.`);
                if (!Number.isFinite(pct) || pct < 0 || pct > 1) throw new Error(`Fila ${i + 1}: porcentaje debe estar entre 0 y 1 (0.25 = 25%).`);
                return { GeneracionLevel: gen, NombreLevel: String(fila?.NombreLevel ?? `Gen${gen}`), porcentaje: pct };
            });
            setImportPendiente({ archivo: archivo.name, filas });
        } catch (err: any) {
            mostrarError(err?.message ? `Archivo inválido: ${err.message}` : 'Archivo inválido: no es un JSON de niveles.');
        }
    };

    const confirmarImportacion = async () => {
        if (!importPendiente) return;
        setImportando(true);
        try {
            // Con un tenant elegido va a ese tenant; sin ninguno, a mi TenantSuperAdmin (o a los globales si se pide).
            const destinoBody = conAlcanceTenant
                ? alcanceBody
                : destinoImport === 'GLOBAL' || !saActorId
                    ? { destino: 'GLOBAL' }
                    : { tenantSuperAdminId: saActorId };
            const res = await apiFetch('/api/referido/comisiones/importar', {
                method: 'POST',
                body: { niveles: importPendiente.filas, ...destinoBody },
            });
            setImportPendiente(null);
            setImportTerminado({
                creados: Number(res?.creados ?? 0),
                actualizados: Number(res?.actualizados ?? 0),
                destino: etiquetaDestinoImport,
            });
            await cargarNiveles();
        } catch (err: any) {
            mostrarError(err.message || 'Error al importar niveles.');
            setImportPendiente(null);
        } finally {
            setImportando(false);
        }
    };

    const abrirEditar = (n: NivelGeneracion) => {
        setEditandoId(adminEntityId(n));
        const pctVal = n.porcentaje * 100;
        setFormEditar({
            NombreLevel: n.NombreLevel,
            porcentaje: `${pctVal % 1 === 0 ? pctVal : pctVal.toFixed(2)}`,
        });
        setModalAbierto(true);
    };

    const handleGuardarEdicion = async () => {
        if (!editandoId) return;
        if (!formEditar.NombreLevel.trim()) {
            mostrarError('El nombre del nivel es obligatorio.');
            return;
        }
        const pct = formEditar.porcentaje.trim() === '' ? NaN : Number(formEditar.porcentaje.replace(',', '.'));
        if (isNaN(pct) || pct < 0 || pct > 100) {
            mostrarError('El porcentaje debe estar entre 0 y 100.');
            return;
        }
        setLoadingEditar(true);
        try {
            await apiFetch(`/api/referido/comisiones/${adminEntityIdForPath(editandoId)}`, {
                method: 'PUT',
                body: {
                    NombreLevel: formEditar.NombreLevel.trim(),
                    porcentaje: pct / 100, // back to decimal for backend
                },
            });
            toast.success('Nivel actualizado correctamente.');
            setModalAbierto(false);
            await cargarNiveles();
        } catch (err: any) {
            mostrarError(err.message || 'Error al actualizar nivel.');
        } finally {
            setLoadingEditar(false);
        }
    };

    const handleEliminar = async (id: string, nombre: string) => {
        if (!window.confirm(`¿Eliminar el nivel ${nombre}? Esta acción no se puede deshacer.`)) return;
        setEliminandoId(id);
        try {
            await apiFetch(`/api/referido/comisiones/${adminEntityIdForPath(id)}`, { method: 'DELETE' });
            toast.success(`Nivel ${nombre} eliminado.`);
            await cargarNiveles();
        } catch (err: any) {
            mostrarError(err.message || 'Error al eliminar nivel.');
        } finally {
            setEliminandoId(null);
        }
    };

    // ── Derived ───────────────────────────────────────────────────────────────

    const ultimoGen = niveles.length > 0
        ? Math.max(...niveles.map(n => n.GeneracionLevel))
        : -1;
    // El backend rechaza niveles por encima del tope de su rol (Gen4; sin tope para DIOS raíz).
    const maxAlcanzado = maxGeneracion !== null && ultimoGen >= maxGeneracion;
    const siguienteGen = ultimoGen + 1;
    const nivelesConComision = niveles.filter(n => n.GeneracionLevel > 0);

    const etiquetaDestinoImport = conAlcanceTenant
        ? (tenantLabel ?? 'el tenant seleccionado')
        : destinoImport === 'GLOBAL' || !saActorId
            ? 'los niveles globales'
            : 'tu TenantSuperAdmin';

    // ── Tabla de datos ────────────────────────────────────────────────────────

    const totalPaginas = Math.max(1, Math.ceil(niveles.length / filasPorPagina));
    const paginaActual = Math.min(pagina, totalPaginas);
    const filasPagina = niveles
        .slice((paginaActual - 1) * filasPorPagina, paginaActual * filasPorPagina)
        .map((n) => ({ ...n, id: n.iud }));

    const columnasNiveles = [
        {
            field: 'GeneracionLevel',
            headerName: 'Generación',
            render: (n: NivelGeneracion) => (
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${GEN_BADGE[n.GeneracionLevel] ?? GEN_BADGE[4]}`}>
                    Gen{n.GeneracionLevel}
                </span>
            ),
        },
        { field: 'NombreLevel', headerName: 'Nombre' },
        {
            field: 'porcentaje',
            headerName: '% Comisión',
            render: (n: NivelGeneracion) => (<span className="font-mono font-semibold text-foreground">{fmtPct(n.porcentaje)}</span>),
        },
        {
            field: 'rol',
            headerName: 'Rol en red',
            render: (n: NivelGeneracion) => (
                <span className="text-muted-foreground">
                    {n.GeneracionLevel === 4 && maxGeneracion === null
                        ? 'Nivel 4'
                        : (GEN_ROL[n.GeneracionLevel] ?? `Nivel ${n.GeneracionLevel}`)}
                </span>
            ),
        },
        {
            field: 'acciones',
            headerName: 'Acciones',
            align: 'center' as const,
            render: (n: NivelGeneracion) => {
                const isEliminando = eliminandoId === n.iud;
                return (
                    <div className="flex items-center justify-center gap-1">
                        <AuditoriaCrudButton
                            entidad="NIVEL_REFERIDO"
                            entidadId={adminEntityIdForPath(adminEntityId(n))}
                            titulo={`Auditoría de ${n.NombreLevel}`}
                        />
                        {!puedeEditar && <span className="text-[11px] text-muted-foreground">—</span>}
                        {puedeEditar && (
                            <button
                                onClick={() => abrirEditar(n)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                                title="Editar"
                            >
                                <Pencil className="w-3 h-3" />
                                Editar
                            </button>
                        )}
                        {puedeCrearEliminar && (
                            <button
                                onClick={() => handleEliminar(n.iud, n.NombreLevel)}
                                disabled={isEliminando}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-destructive hover:text-destructive hover:bg-destructive/10 dark:hover:bg-destructive/30 transition-colors disabled:opacity-50"
                                title="Eliminar"
                            >
                                {isEliminando ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                                Eliminar
                            </button>
                        )}
                    </div>
                );
            },
        },
    ];

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <>
            <Card className="border border-border/50 shadow-sm">

                {/* Header */}
                <CardHeader className="pb-4 px-6 pt-5 border-b border-border/40">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                <GitBranch className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                                <CardTitle className="text-sm font-semibold text-foreground">
                                    Parametrización de Generaciones y Porcentajes
                                </CardTitle>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Define los niveles del sistema multinivel y sus porcentajes de comisión.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={cargarNiveles}
                            disabled={loading}
                            className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                            title="Recargar"
                        >
                            {loading
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : <RefreshCw className="w-4 h-4" />
                            }
                        </button>
                    </div>
                </CardHeader>

                <CardContent className="px-6 py-5 space-y-5">

                    {/* Error */}
                    {errorMsg && (
                        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg text-xs border bg-destructive/10 dark:bg-destructive/30 text-destructive dark:text-destructive border-destructive/20 dark:border-destructive">
                            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    {/* Origen de los niveles: propios del tenant o heredados */}
                    {(conAlcanceTenant || scope === 'TENANT_GLOBAL') && (
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                            <Badge variant={propios ? 'secondary' : 'outline'}>{ORIGEN_LABEL[origen]}</Badge>
                            {!propios && (
                                <span className="text-muted-foreground">
                                    Heredados: se usan los {origen === 'TENANT_SUPERADMIN' ? 'de tu SuperAdmin' : 'globales'} hasta que personalices los tuyos.
                                </span>
                            )}
                        </div>
                    )}

                    {/* Contador + Botón crear */}
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Percent className="w-3.5 h-3.5 text-muted-foreground" />
                            <p className="text-xs text-muted-foreground">
                                Niveles configurados:
                                <span className="font-semibold text-foreground ml-1">
                                    {niveles.length}
                                </span>
                            </p>
                            {/* Estado del tiempo real: verde = conectado; ámbar = reconectando; rojo = sin conexión (se refresca cada 20 s). */}
                            <span
                                data-testid="estado-tiempo-real"
                                className="inline-flex items-center gap-1.5 rounded-full border border-foreground/20 px-2 py-0.5 text-[11px] text-foreground"
                                title={[
                                    estadoSocket === 'connected'
                                        ? 'Conectado: los cambios de otros usuarios llegan al instante.'
                                        : 'Sin conexión en tiempo real: la tabla se actualiza cada 20 s y al volver a la pestaña.',
                                    ultimaActualizacion ? `Última consulta: ${ultimaActualizacion.toLocaleTimeString('es-CO')}` : '',
                                    ultimoAvisoRecibido ? `Último aviso recibido: ${ultimoAvisoRecibido.toLocaleTimeString('es-CO')}` : 'Aún no se ha recibido ningún aviso.',
                                ].filter(Boolean).join('\n')}
                            >
                                <span className={`h-2 w-2 rounded-full ${estadoSocket === 'connected' ? 'bg-green-600' : estadoSocket === 'connecting' ? 'bg-amber-500 animate-pulse' : 'bg-red-600'}`} />
                                {estadoSocket === 'connected' ? 'Tiempo real activo' : estadoSocket === 'connecting' ? 'Reconectando…' : 'Tiempo real inactivo'}
                                {ultimaActualizacion && (
                                    <span className="text-muted-foreground"> · {ultimaActualizacion.toLocaleTimeString('es-CO')}</span>
                                )}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                        {scope === 'SUPER_ADMIN' && (
                            <GovernedButton
                                actionId={MULTILEVEL_ACTION_IDS.MANAGE_TENANT_SCOPE}
                                type="button"
                                size="sm"
                                variant="outline"
                                className="gap-2 h-8 text-xs"
                                onClick={() => setAlcanceDialogOpen(true)}
                            >
                                <Users className="w-3.5 h-3.5" />
                                Dar alcance SA / TG
                            </GovernedButton>
                        )}
                        <GovernedButton
                            actionId={MULTILEVEL_ACTION_IDS.EXPORT_LEVELS}
                            type="button" size="sm" variant="outline" className="gap-2 h-8 text-xs"
                            disabled={loading || niveles.length === 0}
                            onClick={handleExportar}
                        >
                            <Download className="w-3.5 h-3.5" />
                            Exportar
                        </GovernedButton>
                        {puedeImportar && (
                            <>
                                <input ref={inputImportRef} type="file" accept="application/json,.json" className="hidden"
                                    onChange={(e) => void handleArchivoSeleccionado(e)} />
                                <GovernedButton
                                    actionId={MULTILEVEL_ACTION_IDS.IMPORT_LEVELS}
                                    type="button" size="sm" variant="outline" className="gap-2 h-8 text-xs"
                                    disabled={importando}
                                    onClick={() => inputImportRef.current?.click()}
                                >
                                    <Upload className="w-3.5 h-3.5" />
                                    Importar
                                </GovernedButton>
                            </>
                        )}
                        {puedePersonalizar && (
                            <Button size="sm" onClick={handlePersonalizar} disabled={personalizando} className="gap-2 h-8 text-xs">
                                {personalizando && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                Personalizar niveles
                            </Button>
                        )}
                        {!puedePersonalizar && !puedeCrearEliminar && (
                            <Badge variant="secondary" className="text-xs">
                                {puedeEditar
                                    ? 'Puedes editar · sin permiso para crear o eliminar niveles'
                                    : 'Solo lectura · sin permiso para editar'}
                            </Badge>
                        )}
                        {/* El botón de crear siempre se muestra; se deshabilita cuando no aplica. */}
                        {esDiosRaiz && <AlcanceGeneracionesButton modulo="referidos" onSaved={cargarNiveles} />}
                        {puedeAgregarGeneracion && (<GovernedButton actionId="multilevel.generations.create"
                            size="sm"
                            onClick={abrirCrear}
                            disabled={creando || maxAlcanzado || !puedeCrearEliminar}
                            title={maxAlcanzado
                                ? `Ya existe el máximo de generaciones (Gen${maxGeneracion})`
                                : !puedeCrearEliminar ? 'No tienes alcance para crear niveles' : undefined}
                            className="gap-2 h-8 text-xs"
                        >
                            {creando
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <Plus className="w-3.5 h-3.5" />
                            }
                            Crear Gen{siguienteGen}
                        </GovernedButton>)}
                        {/* Indicador del tope de generaciones de tu rol (visible siempre junto al botón de crear). */}
                        {maxGeneracion === null ? (
                            <Badge variant="secondary" className="text-[11px]" title={politicaNiveles ? `Política ${politicaNiveles}: sin tope de generaciones` : 'Tu rol no tiene un tope de generaciones definido'}>
                                {esDiosRaiz ? 'DIOS raíz · ' : ''}sin límite de generaciones
                            </Badge>
                        ) : (
                            <span className="text-[11px] text-muted-foreground" title={politicaNiveles ? `Política ${politicaNiveles}` : undefined}>
                                Máximo permitido: Gen{maxGeneracion}
                            </span>
                        )}
                        </div>
                    </div>

                    <Separator />

                    {/* Tabla */}
                    <DataTable
                        loading={loading && niveles.length === 0}
                        minWidth="720px"
                        minHeight="120px"
                        columns={columnasNiveles}
                        data={filasPagina}
                        emptyMessage={(
                            <span className="flex flex-col items-center gap-2 py-4">
                                <GitBranch className="w-7 h-7 text-muted-foreground/30" />
                                <span className="text-xs">
                                    No hay niveles configurados. Crea el primero (Gen0){puedeImportar ? ' o importa un archivo.' : '.'}
                                </span>
                            </span>
                        )}
                        pagination={{
                            page: paginaActual,
                            pageSize: filasPorPagina,
                            total: niveles.length,
                            pageSizeOptions: [5, 10, 25],
                            onPageChange: setPagina,
                            onPageSizeChange: (n) => { setFilasPorPagina(n); setPagina(1); },
                        }}
                    />

                    {/* Resumen de distribución */}
                    {nivelesConComision.length > 0 && (
                        <>
                            <Separator />
                            <div className="space-y-2.5">
                                <p className="text-xs font-semibold text-foreground">
                                    Distribución al registrarse un nuevo referido
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    El sistema recorre el árbol hacia arriba asignando comisiones por generación.
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {nivelesConComision.map(n => (
                                        <div
                                            key={n.iud}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50 bg-muted/20"
                                        >
                                            <span className={`w-2 h-2 rounded-full shrink-0 ${GEN_DOT[n.GeneracionLevel] ?? 'bg-muted-foreground'}`} />
                                            <span className="text-[11px] font-medium text-foreground">
                                                {n.NombreLevel}
                                            </span>
                                            <span className="text-[11px] font-mono font-bold text-foreground">
                                                {fmtPct(n.porcentaje)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Confirmación de importación: indica qué tenant se actualiza */}
            <Dialog open={!!importPendiente} onOpenChange={(v) => { if (!v && !importando) setImportPendiente(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-sm">Importar niveles</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2 text-sm">
                        <p>
                            Se actualizarán los niveles de <strong>{etiquetaDestinoImport}</strong> con{' '}
                            <strong>{importPendiente?.filas.length}</strong> generación(es) del archivo{' '}
                            <span className="text-muted-foreground">{importPendiente?.archivo}</span>.
                        </p>
                        {/* Sin tenant elegido: el destino por defecto es mi TenantSuperAdmin; se puede importar como globales. */}
                        {!conAlcanceTenant && saActorId && (
                            <fieldset className="space-y-1.5 rounded-md border p-2">
                                <legend className="px-1 text-xs font-medium">Destino de la importación</legend>
                                <label className="flex cursor-pointer items-start gap-2 text-sm">
                                    <input type="radio" name="destino-import" className="mt-1"
                                        checked={destinoImport === 'MI_SA'} onChange={() => setDestinoImport('MI_SA')} />
                                    <span>
                                        Mi TenantSuperAdmin
                                        <span className="block text-[11px] text-muted-foreground">Los niveles quedan con tu SuperAdmin; sus TenantGlobal los heredan.</span>
                                    </span>
                                </label>
                                <label className="flex cursor-pointer items-start gap-2 text-sm">
                                    <input type="radio" name="destino-import" className="mt-1"
                                        checked={destinoImport === 'GLOBAL'} onChange={() => setDestinoImport('GLOBAL')} />
                                    <span>
                                        Niveles globales
                                        <span className="block text-[11px] text-muted-foreground">Sin SuperAdmin (null): son los que usan hoy las comisiones y el registro.</span>
                                    </span>
                                </label>
                            </fieldset>
                        )}
                        <p className="text-xs text-muted-foreground">
                            Las generaciones existentes se actualizan (nombre y porcentaje) y las que falten se crean.
                            No se elimina ningún nivel que no venga en el archivo.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setImportPendiente(null)} disabled={importando}>Cancelar</Button>
                        <Button onClick={() => void confirmarImportacion()} disabled={importando}>
                            {importando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Importar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Tras importar: ofrece dar alcance a los tenants */}
            <Dialog open={!!importTerminado} onOpenChange={(v) => { if (!v) setImportTerminado(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-sm">Importación completada</DialogTitle>
                    </DialogHeader>
                    <p className="text-sm">
                        {importTerminado?.creados} nivel(es) creado(s) y {importTerminado?.actualizados} actualizado(s)
                        en <strong>{importTerminado?.destino}</strong>.
                        {scope === 'SUPER_ADMIN' ? ' ¿Quieres dar alcance a los tenants ahora?' : ''}
                    </p>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setImportTerminado(null)}>Cerrar</Button>
                        {scope === 'SUPER_ADMIN' && (
                            <Button onClick={() => { setImportTerminado(null); setAlcanceDialogOpen(true); }}>
                                Dar alcance SA / TG
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlcanceTenantsMultinivelDialog
                open={alcanceDialogOpen}
                onOpenChange={setAlcanceDialogOpen}
                onSaved={onAlcanceGuardado}
            />

            {/* Modal editar */}
            <Dialog open={modalAbierto} onOpenChange={setModalAbierto}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-sm">
                            <Pencil className="w-4 h-4 text-primary" />
                            Editar nivel de generación
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 py-2">

                        {errorMsg && (
                            <div className="flex items-start gap-2 px-3 py-2 rounded-lg text-xs border bg-destructive/10 dark:bg-destructive/30 text-destructive dark:text-destructive border-destructive/20 dark:border-destructive">
                                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                        )}

                        {/* Nombre */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-foreground flex items-center gap-1">
                                Nombre del nivel
                                <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                placeholder="Gen1"
                                value={formEditar.NombreLevel}
                                onChange={e => setFormEditar(p => ({ ...p, NombreLevel: e.target.value }))}
                                className="h-9 text-sm"
                            />
                        </div>

                        {/* Porcentaje */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium text-foreground flex items-center gap-1">
                                Porcentaje de comisión
                                <Badge variant="outline" className="text-[10px] py-0 font-normal ml-1">%</Badge>
                            </Label>
                            <div className="relative">
                                <Input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="25"
                                    value={formEditar.porcentaje}
                                    onChange={e => {
                                        const valor = e.target.value;
                                        if (/^\d*(?:[.,]\d*)?$/.test(valor) && (valor === '' || valor === '.' || valor === ',' || Number(valor.replace(',', '.')) <= 100)) {
                                            setFormEditar(p => ({ ...p, porcentaje: valor }));
                                        }
                                    }}
                                    className="h-9 text-sm pr-8"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground select-none">
                                    %
                                </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Ingresa el valor como porcentaje. Ejemplo: <span className="font-mono font-medium">25</span> para 25%.
                            </p>
                        </div>
                    </div>

                    <DialogFooter className="gap-2 pt-2">
                        <Button
                            variant="ghost" size="sm"
                            onClick={() => setModalAbierto(false)}
                            disabled={loadingEditar}
                        >
                            Cancelar
                        </Button>
                        <Button
                            size="sm"
                            onClick={handleGuardarEdicion}
                            disabled={loadingEditar}
                            className="gap-2"
                        >
                            {loadingEditar
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <RefreshCw className="w-3.5 h-3.5" />
                            }
                            Guardar cambios
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={crearAbierto} onOpenChange={(abierto) => { if (!creando) setCrearAbierto(abierto); }}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base">
                            <Plus className="w-4 h-4 text-primary" />
                            Crear Gen{siguienteGen}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-1.5 py-2">
                        <Label htmlFor="pct-crear-nivel" className="text-xs font-medium text-foreground flex items-center gap-1">
                            Porcentaje de comisión
                            <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <Input
                                id="pct-crear-nivel"
                                type="text"
                                inputMode="decimal"
                                placeholder="Ej. 25"
                                autoFocus
                                value={pctCrear}
                                onChange={e => {
                                    const valor = e.target.value;
                                    if (/^\d*(?:[.,]\d*)?$/.test(valor) && (valor === '' || valor === '.' || valor === ',' || Number(valor.replace(',', '.')) <= 100)) {
                                        setPctCrear(valor);
                                    }
                                }}
                                onKeyDown={e => { if (e.key === 'Enter') void handleCrear(); }}
                                disabled={creando}
                                className="h-9 text-sm pr-8"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground select-none">%</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            Obligatorio: el sistema no asigna porcentajes por defecto. Ejemplo: <span className="font-mono font-medium">25</span> para 25%.
                        </p>
                    </div>
                    <DialogFooter className="gap-2 pt-2">
                        <Button variant="ghost" size="sm" onClick={() => setCrearAbierto(false)} disabled={creando}>Cancelar</Button>
                        <Button size="sm" onClick={() => void handleCrear()} disabled={creando || pctCrear.trim() === ''} className="gap-2">
                            {creando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                            Crear
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
