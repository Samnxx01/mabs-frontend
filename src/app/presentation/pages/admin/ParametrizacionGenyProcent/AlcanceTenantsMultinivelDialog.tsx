import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Loader2, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiFetch } from '@/app/services/api';
import {
    describeTenantSuperAdminOption,
    getJerarquiaUsuarios,
    getTenantsGlobalRegistro,
    getTenantsSuperAdmin,
    type TenantGlobalNode,
} from '@/app/services/tenantUsuariosService';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import type { AlcanceMultinivel } from './ParametrizacionGenyProcent';

const ALCANCES: { value: AlcanceMultinivel; label: string }[] = [
    { value: 'VER', label: 'Solo visualizar' },
    { value: 'EDITAR', label: 'Visualizar y editar' },
    { value: 'TOTAL', label: 'Total (editar, crear y eliminar)' },
];
const ALCANCE_LABEL = Object.fromEntries(ALCANCES.map((a) => [a.value, a.label])) as Record<AlcanceMultinivel, string>;

type Tipo = 'SA' | 'TG';

interface FilaTenant {
    tipo: Tipo;
    id: string;
    label: string;
    detalle: string;
    /** TenantSuperAdmin al que pertenece (solo TG). */
    saId: string | null;
    actual: AlcanceMultinivel | null;
    nuevo: AlcanceMultinivel | null;
    /** Sin lectura del alcance vigente (p. ej. sin permiso): se puede asignar igualmente. */
    sinLectura?: boolean;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Se llama tras guardar para que la pantalla recargue el alcance del tenant activo. */
    onSaved?: () => void;
}

const rutaAlcance = (fila: Pick<FilaTenant, 'tipo' | 'id'>): string =>
    `/api/governance/parametrizacion/${fila.tipo === 'SA' ? 'superadmin' : 'global'}/${adminEntityIdForPath(fila.id)}`;

/**
 * Lista TODOS los tenants al alcance del usuario (TenantSuperAdmin y TenantGlobal) y permite dar a cada uno
 * su alcance multinivel: solo visualizar, visualizar y editar, o total.
 */
export default function AlcanceTenantsMultinivelDialog({ open, onOpenChange, onSaved }: Props) {
    const [filas, setFilas] = useState<FilaTenant[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [busqueda, setBusqueda] = useState('');

    const cargar = useCallback(async () => {
        setLoading(true);
        try {
            // Unión de varias fuentes: ninguna sola trae todos los tenants (el árbol omite SA sin TG, etc.).
            const [jerarquia, sas, tgsRegistro] = await Promise.all([
                getJerarquiaUsuarios({ forceRefresh: true }).catch(() => null),
                getTenantsSuperAdmin(true).catch(() => ({ tenants: [] })),
                getTenantsGlobalRegistro(true).catch(() => ({ tenantsGlobales: [] })),
            ]);

            const porId = new Map<string, FilaTenant>();
            const agregar = (fila: FilaTenant): void => {
                const previa = porId.get(`${fila.tipo}:${fila.id}`);
                // Se conservan los datos más completos (etiqueta y SA) de las distintas fuentes.
                porId.set(`${fila.tipo}:${fila.id}`, previa
                    ? { ...previa, saId: previa.saId ?? fila.saId, detalle: previa.detalle || fila.detalle }
                    : fila);
            };

            sas.tenants.forEach((sa) => {
                const id = adminEntityId(sa);
                if (!id) return;
                const { primary, principalLine } = describeTenantSuperAdminOption(sa, { ocultarRamaJerarquia: true });
                agregar({ tipo: 'SA', id, label: primary, detalle: principalLine, saId: null, actual: null, nuevo: null });
            });

            const nodos: TenantGlobalNode[] = [];
            const recoger = (lista: TenantGlobalNode[]): void => lista.forEach((n) => {
                nodos.push(n);
                recoger(n.subTenantGlobales ?? []);
            });
            recoger(jerarquia?.tenantsGlobales ?? []);
            (jerarquia?.superAdminTree ?? []).forEach((n) => recoger(n.tenantsGlobales ?? []));

            nodos.forEach((nodo) => {
                const sa = nodo.tenantSuperAdmin;
                const saId = sa?.iud ?? null;
                if (sa?.iud) {
                    agregar({
                        tipo: 'SA',
                        id: sa.iud,
                        label: sa.corporativoPerfil?.razon_social ?? sa.corporativoPerfil?.titulo ?? `SuperAdmin ${sa.codigoJerarquia ?? sa.iud}`,
                        detalle: sa.codigoJerarquia ?? '',
                        saId: null,
                        actual: null,
                        nuevo: null,
                    });
                }
                if (nodo.tenantGlobal) {
                    const id = adminEntityId(nodo.tenantGlobal);
                    agregar({
                        tipo: 'TG',
                        id,
                        label: nodo.tenantGlobal.razon_social ?? nodo.tenantGlobal.titulo ?? id,
                        detalle: nodo.tenantGlobal.nit_ruc_rtn ?? '',
                        saId,
                        actual: null,
                        nuevo: null,
                    });
                }
            });

            tgsRegistro.tenantsGlobales.forEach((tg) => {
                const id = adminEntityId(tg);
                if (!id) return;
                agregar({
                    tipo: 'TG',
                    id,
                    label: tg.coporativo?.razon_social ?? tg.coporativo?.titulo ?? tg.codigoJerarquia ?? id,
                    detalle: tg.codigoJerarquia ?? '',
                    saId: adminEntityId(tg.tenantSuperAdmin) || null,
                    actual: null,
                    nuevo: null,
                });
            });

            const lista = [...porId.values()];
            // Alcance vigente de cada tenant (una consulta por tenant).
            await Promise.all(lista.map(async (fila) => {
                try {
                    const r = await apiFetch(rutaAlcance(fila), { method: 'GET' });
                    const valor = (r?.parametrizacion?.alcanceMultinivel as AlcanceMultinivel | undefined)
                        ?? (fila.tipo === 'SA' ? 'TOTAL' : 'VER');
                    fila.actual = valor;
                    fila.nuevo = valor;
                } catch {
                    fila.sinLectura = true;
                }
            }));
            setFilas(lista);
        } catch (err: any) {
            toast.error(err?.message || 'No se pudieron cargar los tenants.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (open) { setBusqueda(''); void cargar(); }
    }, [open, cargar]);

    const setNuevo = (tipo: Tipo, id: string, valor: AlcanceMultinivel): void =>
        setFilas((prev) => prev.map((f) => (f.tipo === tipo && f.id === id ? { ...f, nuevo: valor } : f)));

    /** Un SA aplica el mismo alcance a todos sus TenantGlobal (además del suyo propio). */
    const aplicarASaYSusTg = (saId: string, valor: AlcanceMultinivel): void =>
        setFilas((prev) => prev.map((f) => ((f.tipo === 'SA' && f.id === saId) || (f.tipo === 'TG' && f.saId === saId)
            ? { ...f, nuevo: valor }
            : f)));

    const grupos = useMemo(() => {
        const q = busqueda.trim().toLowerCase();
        const coincide = (f: FilaTenant): boolean => !q || `${f.label} ${f.detalle}`.toLowerCase().includes(q);
        const sas = filas.filter((f) => f.tipo === 'SA');
        const tgs = filas.filter((f) => f.tipo === 'TG');
        const conSa = sas.map((sa) => ({ sa, tgs: tgs.filter((t) => t.saId === sa.id) }));
        const huerfanos = tgs.filter((t) => !t.saId || !sas.some((s) => s.id === t.saId));
        return {
            conSa: conSa
                .map((g) => ({ sa: g.sa, tgs: g.tgs, saCoincide: coincide(g.sa), tgsVisibles: g.tgs.filter(coincide) }))
                .filter((g) => g.saCoincide || g.tgsVisibles.length > 0),
            huerfanos: huerfanos.filter(coincide),
        };
    }, [filas, busqueda]);

    const cambios = useMemo(
        () => filas.filter((f) => f.nuevo !== null && f.nuevo !== f.actual),
        [filas],
    );

    const guardar = async (): Promise<void> => {
        setSaving(true);
        const resultados = await Promise.allSettled(cambios.map((f) => apiFetch(rutaAlcance(f), {
            method: 'PUT',
            body: { alcanceMultinivel: f.nuevo },
        })));
        const fallidos = resultados.filter((r) => r.status === 'rejected').length;
        if (fallidos) toast.error(`${fallidos} de ${cambios.length} cambios no se pudieron guardar.`);
        else toast.success('Alcance actualizado.');
        setSaving(false);
        await cargar();
        onSaved?.();
        if (!fallidos) onOpenChange(false);
    };

    const renderFila = (fila: FilaTenant, sangria = false) => {
        const modificado = fila.nuevo !== fila.actual;
        return (
            <div key={`${fila.tipo}:${fila.id}`}
                className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${sangria ? 'pl-8' : ''}`}>
                <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                        <Badge variant={fila.tipo === 'SA' ? 'default' : 'secondary'} className="text-[10px]">
                            {fila.tipo === 'SA' ? 'TenantSuperAdmin' : 'TenantGlobal'}
                        </Badge>
                        <p className="truncate text-sm font-medium">{fila.label}</p>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                        {fila.detalle ? `${fila.detalle} · ` : ''}
                        Alcance actual: {fila.actual ? ALCANCE_LABEL[fila.actual] : 'sin lectura'}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Select
                        value={fila.nuevo ?? undefined}
                        onValueChange={(v) => (fila.tipo === 'SA'
                            ? aplicarASaYSusTg(fila.id, v as AlcanceMultinivel)
                            : setNuevo(fila.tipo, fila.id, v as AlcanceMultinivel))}
                    >
                        <SelectTrigger className={`h-8 w-56 text-xs ${modificado ? 'border-primary' : ''}`}>
                            <SelectValue placeholder="Dar alcance…" />
                        </SelectTrigger>
                        <SelectContent>
                            {ALCANCES.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        );
    };

    const hayTenants = grupos.conSa.length > 0 || grupos.huerfanos.length > 0;

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!saving) onOpenChange(v); }}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Dar alcance multinivel a los tenants</DialogTitle>
                    <DialogDescription>
                        Todos los tenants a tu alcance. Elige para cada uno si puede solo visualizar, editar o gestionar por
                        completo las generaciones y porcentajes. Al elegirlo en un TenantSuperAdmin se aplica también a sus TenantGlobal.
                    </DialogDescription>
                </DialogHeader>

                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-8" placeholder="Buscar tenant…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
                </div>

                {loading ? (
                    <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : !hayTenants ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No se encontraron tenants.</p>
                ) : (
                    <div className="space-y-3">
                        {grupos.conSa.map(({ sa, tgsVisibles, tgs }) => (
                            <div key={sa.id} className="divide-y rounded-lg border">
                                {renderFila(sa)}
                                {tgsVisibles.map((tg) => renderFila(tg, true))}
                                {tgs.length === 0 && (
                                    <p className="px-3 py-2 pl-8 text-[11px] text-muted-foreground">Sin TenantGlobal asociados.</p>
                                )}
                            </div>
                        ))}
                        {grupos.huerfanos.length > 0 && (
                            <div className="divide-y rounded-lg border">
                                <p className="px-3 py-2 text-[11px] uppercase tracking-wide text-muted-foreground">TenantGlobal sin TenantSuperAdmin visible</p>
                                {grupos.huerfanos.map((tg) => renderFila(tg))}
                            </div>
                        )}
                    </div>
                )}

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
                    <Button onClick={() => void guardar()} disabled={saving || loading || cambios.length === 0}>
                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar{cambios.length ? ` (${cambios.length})` : ''}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
