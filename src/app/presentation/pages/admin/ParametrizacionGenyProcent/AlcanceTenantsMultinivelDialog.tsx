import { Loader2, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    ALCANCES,
    ALCANCE_LABEL,
    type AlcanceMultinivel,
    type FilaTenant,
} from '@/app/services/admin/alcanceTenantsMultinivelUtil';
import { useAlcanceTenantsMultinivel } from './hooks/useAlcanceTenantsMultinivel';

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Se llama tras guardar para que la pantalla recargue el alcance del tenant activo. */
    onSaved?: () => void;
}

/**
 * Lista TODOS los tenants al alcance del usuario (TenantSuperAdmin y TenantGlobal) y permite dar a cada uno
 * su alcance multinivel: solo visualizar, visualizar y editar, o total.
 */
export default function AlcanceTenantsMultinivelDialog({ open, onOpenChange, onSaved }: Props) {
    const { loading, puedeParametrizar, saving, busqueda, setBusqueda, grupos, cambios, cambiarAlcance, guardar } =
        useAlcanceTenantsMultinivel({ open, onOpenChange, onSaved });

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
                        onValueChange={(v) => cambiarAlcance(fila, v as AlcanceMultinivel)}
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
                    <Button onClick={() => void guardar()} disabled={saving || loading || !puedeParametrizar || cambios.length === 0}>
                        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Guardar{cambios.length ? ` (${cambios.length})` : ''}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
