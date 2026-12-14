import { ModosAutorizacionModal } from '@/app/modules/afiliado-permisos/components/ModosAutorizacionModal';
import AccionesRolEditor from './AccionesRolEditor';
import React from 'react';
import { useRolesCorporativosModal } from '@/app/hooks/admin/useRolesCorporativosModal';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Building2, Check, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';

import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';

interface RolesCorporativosModalProps {
    open: boolean;
    onClose: () => void;
}

export const RolesCorporativosModal = ({ open, onClose }: RolesCorporativosModalProps): React.ReactElement => {
    const {
        roles,
        loading,
        nuevoRol,
        setNuevoRol,
        corporativos,
        corporativoId,
        setCorporativoId,
        corporativoEditado,
        setCorporativoEditado,
        creando,
        editandoId,
        setEditandoId,
        nombreEditado,
        setNombreEditado,
        confirmarDesactivarId,
        setConfirmarDesactivarId,
        procesandoId,
        cargarRoles,
        handleCrear,
        handleGuardarEdicion,
        handleDesactivar,
    } = useRolesCorporativosModal(open);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden p-4 sm:p-6">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-primary" />
                        Roles Corporativos
                    </DialogTitle>
                </DialogHeader>

                <div className="min-w-0 space-y-5 py-2">
                    <ModosAutorizacionModal onCambio={() => void cargarRoles()} />
                    <Label>Corporativo del nuevo rol</Label>
                    <Select value={corporativoId || undefined} onValueChange={setCorporativoId} disabled={creando}>
                        <SelectTrigger><SelectValue placeholder="Selecciona corporativo" /></SelectTrigger>
                        <SelectContent>{corporativos.map(c => <SelectItem key={resolveEntityPublicId(c)} value={resolveEntityPublicId(c)}>{c.coporativo?.razon_social || c.coporativo?.titulo || c.codigoJerarquia || resolveEntityPublicId(c)}</SelectItem>)}</SelectContent>
                    </Select>
                    {/* Crear nuevo rol */}
                    <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
                        <p className="text-sm font-semibold">Nuevo rol corporativo</p>
                        <div className="flex gap-2">
                            <Input
                                placeholder="Ej: SUPERVISOR"
                                value={nuevoRol}
                                onChange={e => setNuevoRol(e.target.value.toUpperCase())}
                                onKeyDown={e => e.key === 'Enter' && void handleCrear()}
                                disabled={creando}
                            />
                            <Button onClick={handleCrear} disabled={creando || !nuevoRol.trim()} size="sm">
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
                                Sin roles corporativos configurados.
                            </p>
                        ) : (
                            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                                {roles.map((r, i) => {
                                    const id = resolveEntityPublicId(r);
                                    const enEdicion = id !== '' && editandoId === id;
                                    const confirmando = id !== '' && confirmarDesactivarId === id;
                                    const ocupado = procesandoId === id;
                                    // CLIENTE / INVITADO de plataforma: se pueden editar, pero el login y el checkout los buscan por nombre.
                                    const plataforma = !r.tenantCorporativo && ['CLIENTE', 'INVITADO'].includes(String(r.rol).toUpperCase());
                                    return (
                                        <div
                                            key={id || `${r.rol}-${i}`}
                                            className="flex min-w-0 flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm"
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
                                                    className="h-9 min-w-0 w-full flex-none"
                                                />
                                            ) : (
                                                <div className="min-w-0 flex-1 basis-40">
                                                    <span className="break-words font-mono font-medium">{r.rol}</span>
                                                    <p className="break-words text-xs text-muted-foreground">{corporativos.find(c => resolveEntityPublicId(c) === normalizePublicIdForApi(r.tenantCorporativo))?.coporativo?.razon_social || (r.tenantCorporativo ? 'Corporativo asignado' : 'Sin corporativo: puedes asignarlo al editar')}</p>
                                                </div>
                                            )}
                                            {enEdicion && <Select value={corporativoEditado || undefined} onValueChange={setCorporativoEditado} disabled={ocupado}>
                                                <SelectTrigger className="w-full min-w-0" aria-label="Corporativo del rol"><SelectValue placeholder="Selecciona corporativo" /></SelectTrigger>
                                                <SelectContent>{corporativos.map(c => <SelectItem key={resolveEntityPublicId(c)} value={resolveEntityPublicId(c)}>{c.coporativo?.razon_social || c.coporativo?.titulo || c.codigoJerarquia || resolveEntityPublicId(c)}</SelectItem>)}</SelectContent>
                                            </Select>}
                                            {enEdicion && <ModosAutorizacionModal rolId={id} onCambio={() => void cargarRoles()} />}
                                            {!enEdicion && <AccionesRolEditor tipo="rolesCorporativos" rolId={id} />}
                                            <div className="flex flex-wrap items-center gap-1 ml-auto">
                                                {!enEdicion && !confirmando && (
                                                    <Badge variant="outline" className="text-xs">
                                                        {r.tenantCorporativo ? 'Corporativo asignado' : 'Sin corporativo'}
                                                    </Badge>
                                                )}
                                                {enEdicion ? (
                                                    <>
                                                        <Button size="icon" variant="ghost" className="h-7 w-7" disabled={ocupado || !nombreEditado.trim()} onClick={() => void handleGuardarEdicion(r)} aria-label="Guardar rol y corporativo">
                                                            {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                                                        </Button>
                                                        <Button size="icon" variant="ghost" className="h-7 w-7" disabled={ocupado} onClick={() => setEditandoId(null)} aria-label="Cancelar edición">
                                                            <X className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </>
                                                ) : confirmando ? (
                                                    <>
                                                        <span className="text-xs text-destructive">{plataforma ? '¿Desactivar rol de plataforma?' : '¿Desactivar?'}</span>
                                                        <Button size="sm" variant="destructive" className="h-7 px-2" disabled={ocupado} onClick={() => void handleDesactivar(r)}>
                                                            {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Sí'}
                                                        </Button>
                                                        <Button size="sm" variant="outline" className="h-7 px-2" disabled={ocupado} onClick={() => setConfirmarDesactivarId(null)}>No</Button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            className="h-7 w-7"
                                                            disabled={!id}
                                                            title={plataforma ? 'Rol de plataforma: renombrarlo puede afectar el login y la membresía' : 'Editar nombre'}
                                                            onClick={() => { setEditandoId(id); setNombreEditado(r.rol); setCorporativoEditado(normalizePublicIdForApi(r.tenantCorporativo) || (corporativos.length === 1 ? resolveEntityPublicId(corporativos[0]) : '')); setConfirmarDesactivarId(null); }}
                                                            aria-label="Editar rol"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                        </Button>
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                            disabled={!id}
                                                            title={plataforma ? 'Rol de plataforma: desactivarlo puede afectar el registro de clientes' : 'Desactivar rol'}
                                                            onClick={() => { setConfirmarDesactivarId(id); setEditandoId(null); }}
                                                            aria-label="Desactivar rol"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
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
    );
};
