import { esAlcanceSuperAdmin, rolVisibleEnAlcance } from '@/app/services/acceso/alcanceUsuarios';
import AccionesRolEditor from './AccionesRolEditor';
import type React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, Globe, Plus, RefreshCw, Trash2, AlertTriangle, Check, Pencil, RotateCcw, X } from 'lucide-react';
import { useRolesGlobalesModal } from '@/app/hooks/admin/useRolesGlobalesModal';
import type { RolGlobal } from '@/app/types/rolesGlobales';
import { esRolDiosRecortado, esRolDiosSinRecortar } from '@/app/utils/esDios';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';

interface RolesGlobalesModalProps {
    open: boolean;
    onClose: () => void;
    scope: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO';
}

// ─── Sub-modal de confirmación ────────────────────────────────────────────────

interface ConfirmModalProps {
    rol: RolGlobal | null;
    scope: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO';
    onDesactivar: () => void;
    onEliminar: () => void;
    onClose: () => void;
    loading: boolean;
}

const ConfirmDeleteModal = ({
    rol,
    scope,
    onDesactivar,
    onEliminar,
    onClose,
    loading,
}: ConfirmModalProps): React.ReactElement => (
    <Dialog open={rol !== null} onOpenChange={() => !loading && onClose()}>
        <DialogContent className="sm:max-w-sm p-6">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-destructive">
                    <AlertTriangle className="h-5 w-5" />
                    {esAlcanceSuperAdmin(scope) ? 'Acción sobre rol' : 'Desactivar rol'}
                </DialogTitle>
            </DialogHeader>

            <div className="py-3 space-y-2">
                <p className="text-sm text-muted-foreground">
                    Rol: <span className="font-mono font-semibold text-foreground">{rol?.nombreRol}</span>
                </p>

                {esAlcanceSuperAdmin(scope) ? (
                    <p className="text-sm text-muted-foreground">
                        Selecciona la acción a realizar sobre este rol.
                    </p>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        El rol quedará inactivo pero podrá reactivarse.
                    </p>
                )}
            </div>

            <DialogFooter className="flex gap-2 flex-col sm:flex-row">
                <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={loading}
                    className="sm:order-first"
                >
                    Cancelar
                </Button>

                {/* Desactivar — disponible para TG y SA */}
                <Button
                    variant="secondary"
                    onClick={onDesactivar}
                    disabled={loading}
                >
                    {loading
                        ? <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        : <Trash2 className="h-4 w-4 mr-2" />}
                    Desactivar
                </Button>

                {/* Eliminar definitivo — solo SA */}
                {esAlcanceSuperAdmin(scope) && (
                    <Button
                        variant="destructive"
                        onClick={onEliminar}
                        disabled={loading}
                    >
                        {loading
                            ? <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            : <Trash2 className="h-4 w-4 mr-2" />}
                        Eliminar definitivo
                    </Button>
                )}
            </DialogFooter>
        </DialogContent>
    </Dialog>
);

// ─── Modal principal ──────────────────────────────────────────────────────────

export const RolesGlobalesModal = ({
    open,
    onClose,
    scope,
}: RolesGlobalesModalProps): React.ReactElement => {
    const {
      roles,
      loading,
      nuevoRol,
      setNuevoRol,
      creando,
      rolParaEliminar,
      setRolParaEliminar,
      procesando,
      editandoId,
      setEditandoId,
      nombreEditado,
      setNombreEditado,
      procesandoId,
      cargarRoles,
      handleCrear,
      handleGuardarEdicion,
      handleReactivar,
      handleDesactivar,
      handleEliminarDefinitivo,
    } = useRolesGlobalesModal(open);

    return (
        <>
            <Dialog open={open} onOpenChange={onClose}>
                <DialogContent className="sm:max-w-md p-6">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Globe className="h-5 w-5 text-primary" />
                            Roles Globales
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-5 py-2">
                        {/* Crear nuevo rol */}
                        <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
                            <p className="text-sm font-semibold">Nuevo rol global</p>
                            {esRolDiosRecortado(nuevoRol) ? (
                                <p className="text-xs text-muted-foreground">
                                    La primera vez crea catálogos NVL, tenant SuperAdmin SA-0001 y counters jerárquicos (operación pesada).
                                </p>
                            ) : null}
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Ej: AUDITOR"
                                    value={nuevoRol}
                                    onChange={e => setNuevoRol(e.target.value.toUpperCase())}
                                    onKeyDown={e => e.key === 'Enter' && void handleCrear()}
                                    disabled={creando}
                                />
                                <Button
                                    onClick={handleCrear}
                                    disabled={creando || !nuevoRol.trim()}
                                    size="sm"
                                >
                                    {creando
                                        ? <Loader2 className="h-4 w-4 animate-spin" />
                                        : <Plus className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>

                        {/* Lista */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-sm font-semibold">Roles existentes</Label>
                                <Button variant="ghost" size="sm" onClick={cargarRoles} disabled={loading}>
                                    {loading
                                        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        : <RefreshCw className="h-3.5 w-3.5" />}
                                </Button>
                            </div>

                            {loading ? (
                                <div className="flex justify-center py-6">
                                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                                </div>
                            ) : roles.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                    Sin roles configurados.
                                </p>
                            ) : (
                                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                                    {roles
                                        .filter(r => rolVisibleEnAlcance(scope, r.nombreRol))
                                        .map(r => {
                                        const id = resolveEntityPublicId(r);
                                        const enEdicion = id !== '' && editandoId === id;
                                        const ocupado = procesandoId === id;
                                        // Solo evita el intento en pantalla; el backend protege a DIOS de todas formas.
                                        const esSuper = esRolDiosSinRecortar(r.nombreRol);
                                        return (
                                        <div
                                            key={id}
                                            className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                                        >
                                            {enEdicion ? (
                                                <Input
                                                    autoFocus
                                                    value={nombreEditado}
                                                    onChange={(e) => setNombreEditado(e.target.value.toUpperCase())}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') void handleGuardarEdicion(r);
                                                        if (e.key === 'Escape') setEditandoId(null);
                                                    }}
                                                    disabled={ocupado}
                                                    className="h-8"
                                                />
                                            ) : (
                                                <span className="font-mono font-medium">{r.nombreRol}</span>
                                            )}
                                            {!enEdicion && <AccionesRolEditor tipo="roles" rolId={id} />}
                                            <div className="flex items-center gap-1">
                                                {enEdicion ? (
                                                    <>
                                                        <Button size="icon" variant="ghost" className="h-7 w-7" disabled={ocupado || !nombreEditado.trim()} onClick={() => void handleGuardarEdicion(r)} aria-label="Guardar nombre">
                                                            {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                                                        </Button>
                                                        <Button size="icon" variant="ghost" className="h-7 w-7" disabled={ocupado} onClick={() => setEditandoId(null)} aria-label="Cancelar edición">
                                                            <X className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Badge
                                                            variant={r.estado ? 'default' : 'secondary'}
                                                            className="text-xs"
                                                        >
                                                            {r.estado ? 'Activo' : 'Inactivo'}
                                                        </Badge>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-7 w-7"
                                                            disabled={esSuper || !id}
                                                            title={esSuper ? 'El rol DIOS no se puede modificar' : 'Editar nombre'}
                                                            onClick={() => { setEditandoId(id); setNombreEditado(r.nombreRol); }}
                                                            aria-label="Editar rol"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                        </Button>
                                                        {!r.estado && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7"
                                                                disabled={ocupado || esSuper}
                                                                title="Reactivar rol"
                                                                onClick={() => void handleReactivar(r)}
                                                                aria-label="Reactivar rol"
                                                            >
                                                                {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                                                            </Button>
                                                        )}
                                                        {r.estado && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                                onClick={() => setRolParaEliminar(r)}
                                                                aria-label="Desactivar o eliminar rol"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </Button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end pt-2">
                        <Button variant="outline" onClick={onClose}>Cerrar</Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Sub-modal de confirmación */}
            <ConfirmDeleteModal
                rol={rolParaEliminar}
                scope={scope}
                onDesactivar={() => void handleDesactivar()}
                onEliminar={() => void handleEliminarDefinitivo()}
                onClose={() => setRolParaEliminar(null)}
                loading={procesando}
            />
        </>
    );
};
