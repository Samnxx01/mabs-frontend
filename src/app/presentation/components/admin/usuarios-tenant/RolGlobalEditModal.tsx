import { esAlcanceSuperAdmin } from '@/app/services/acceso/alcanceUsuarios';
import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Loader2, Globe, UserCog, UserX, Eye, EyeOff } from 'lucide-react';
import { describeTenantSuperAdminOption } from '@/app/services/tenantUsuariosService';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useRolGlobalEditModal, type RolGlobalEditModalProps } from '@/app/hooks/useRolGlobalEditModal';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';

export const RolGlobalEditModal = ({
    open,
    onClose,
    usuario,
    tenantsGlobales = [],
    tenantGlobalActual,
    scope,
    permitirUsuarioPrincipal = false,
    onSave,
    onDeactivate,
    isUpdating = false,
    isDeactivating = false,
    updateError,
}: RolGlobalEditModalProps): React.ReactElement => {
    const { rolBloqueado, roles, loadingRoles, loadingRolesGlobales, tenantsSuperAdmin, loadingTenants,
        mostrarPassword, setMostrarPassword, padreInfo, form, setForm, bloqueo,
        usarRolesGlobales, rolesGlobalesDestino, handleSubmit, tgLabel } = useRolGlobalEditModal({
        open, onClose, usuario, tenantsGlobales, tenantGlobalActual, scope, permitirUsuarioPrincipal, onSave,
    });

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md p-6">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Globe className="h-5 w-5 text-primary" />
                        <UserCog className="h-5 w-5 text-primary" />
                        Editar rol — Tenant Global
                        {tgLabel && (
                            <span className="text-sm font-normal text-muted-foreground ml-1 truncate max-w-[160px]">
                                · {tgLabel}
                            </span>
                        )}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <BloqueoFormularioAviso estado={bloqueo} />
                    <fieldset disabled={bloqueo.soloLectura} className="m-0 min-w-0 border-0 p-0">
                    <div className="py-4 space-y-4">

                        {/* Usuario */}
                        <div className="rounded-md bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">{usuario?.correo}</span>
                            {(usuario?.rolGlobal?.nombre || usuario?.rol) && (
                                <span className="ml-2 text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                                    {usuario?.rolGlobal?.nombre || usuario?.rol}
                                </span>
                            )}
                        </div>

                        {/* Selector de Rol */}
                        <div className="space-y-2">
                            <Label>
                                Rol Global
                                {usarRolesGlobales && (
                                    <span className="ml-1 text-xs text-muted-foreground">(catálogo de roles globales)</span>
                                )}
                            </Label>
                            {usarRolesGlobales ? (
                                loadingRolesGlobales ? (
                                    <Precarga variante="seccion" mensaje="Cargando roles globales" />
                                ) : (
                                    <>
                                        <Select disabled={rolBloqueado} value={form.rolGlobalId} onValueChange={v => setForm(f => ({ ...f, rolGlobalId: v }))}>
                                            <SelectTrigger>
                                                <SelectValue placeholder={form.tenantDestinoId ? 'Selecciona un rol global' : 'Selecciona primero el tenant destino'} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {rolesGlobalesDestino.map((rol) => {
                                                    const rolId = normalizePublicIdForApi(resolveEntityPublicId(rol));
                                                    return (
                                                        <SelectItem key={rolId} value={rolId}>
                                                            {rol.nombre ?? rol.codigo}{rol.codigo && rol.nombre ? ` · ${rol.codigo}` : ''}
                                                        </SelectItem>
                                                    );
                                                })}
                                            </SelectContent>
                                        </Select>
                                        {rolesGlobalesDestino.length === 0 && (
                                            <p className="text-xs text-muted-foreground">
                                                No hay roles globales asignables para este tenant global.
                                            </p>
                                        )}
                                    </>
                                )
                            ) : loadingRoles ? (
                                <Precarga variante="seccion" mensaje="Cargando roles" />
                            ) : (
                                <Select disabled={rolBloqueado} value={form.rol} onValueChange={v => setForm(f => ({ ...f, rol: v }))}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecciona un rol" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {roles.map(r => (
                                            <SelectItem key={r.nombreRol} value={r.nombreRol}>
                                                {r.nombreRol}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        </div>

                        {rolBloqueado && (
                            <p className="text-xs text-muted-foreground">No puedes cambiar tu propio rol ni tu tenant.</p>
                        )}

                        {/* Nueva contraseña */}
                        <div className="space-y-2">
                            <Label htmlFor="rg-password">
                                Nueva contraseña
                                <span className="ml-1 text-xs text-muted-foreground">(opcional, mín. 6)</span>
                            </Label>
                            <div className="relative">
                                <Input
                                    id="rg-password"
                                    name="password"
                                    type={mostrarPassword ? 'text' : 'password'}
                                    placeholder="Dejar vacío para no cambiar"
                                    value={form.password}
                                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                                    minLength={6}
                                    autoComplete="new-password"
                                    className="pr-10"
                                />
                                <button
                                    type="button"
                                    onClick={() => setMostrarPassword(v => !v)}
                                    className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                                    aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                    tabIndex={-1}
                                >
                                    {mostrarPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>

                        {padreInfo && (
                            <div className="rounded-md border border-border bg-muted/30 p-3 text-sm" role="note">
                                <span className="font-medium text-foreground">Hijo de </span>
                                <span className="text-foreground">{padreInfo.etiqueta}</span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                    Este usuario depende de ese usuario principal (padre). Si pierde la marca de principal, pierde los permisos que recibió de él.
                                </span>
                            </div>
                        )}

                        {/* Usuario principal (padre) del rol y tenant: solo con excepción y para el padre del tenant */}
                        {permitirUsuarioPrincipal && (
                        <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3">
                            <input
                                type="checkbox"
                                className="mt-1 h-4 w-4"
                                checked={form.usuarioPrincipal}
                                onChange={(event) => setForm((current) => ({ ...current, usuarioPrincipal: event.target.checked }))}
                            />
                            <span>
                                <span className="block text-sm font-medium text-foreground">Usuario principal (padre)</span>
                                <span className="block text-xs text-muted-foreground">
                                    Queda como principal dentro de la jerarquía: administra y puede designar a otros bajo él.
                                    Quien lo designa queda por encima y no puede ser modificado por él.
                                </span>
                            </span>
                        </label>
                        )}

                        {/* Reasignar Tenant Global — solo SUPER_ADMIN */}
                        {esAlcanceSuperAdmin(scope) && !rolBloqueado && (
                            <div className="space-y-4 rounded-md border border-border p-3">
                                <label className="flex cursor-pointer items-start gap-3 rounded-md bg-muted/30 p-3">
                                    <input
                                        type="checkbox"
                                        className="mt-1 h-4 w-4"
                                        checked={form.parametrizarTenant}
                                        onChange={(event) => setForm((current) => ({
                                            ...current,
                                            parametrizarTenant: event.target.checked,
                                        }))}
                                    />
                                    <span>
                                        <span className="block text-sm font-medium text-foreground">Parametrizar o reasignar tenant</span>
                                        <span className="block text-xs text-muted-foreground">
                                            Activa esta opción solamente si deseas cambiar la relación SA/TG del usuario.
                                            Desactivada, solo se actualizarán el rol y la contraseña.
                                        </span>
                                    </span>
                                </label>
                                {form.parametrizarTenant && (<>
                                <div className="space-y-2">
                                    <Label>Tipo de tenant destino</Label>
                                    <Select
                                        value={form.tenantDestinoTipo}
                                        onValueChange={(value: 'SA' | 'TG') => setForm((current) => ({
                                            ...current,
                                            tenantDestinoTipo: value,
                                            tenantDestinoId: '',
                                        }))}
                                    >
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="SA">Tenant SA</SelectItem>
                                            <SelectItem value="TG">Tenant TG</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>
                                        {form.tenantDestinoTipo === 'SA'
                                            ? 'Reasignar Tenant SA'
                                            : 'Reasignar Tenant Global'}
                                    </Label>
                                    <Select
                                        value={form.tenantDestinoId}
                                        onValueChange={v => setForm(f => ({ ...f, tenantDestinoId: v }))}
                                        disabled={loadingTenants}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder={loadingTenants ? <Precarga variante="linea" mensaje="Cargando tenants" /> : 'Selecciona un tenant'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {form.tenantDestinoTipo === 'SA'
                                                ? tenantsSuperAdmin.map((sa) => {
                                                    const saId = resolveEntityPublicId(sa);
                                                    return (
                                                        <SelectItem key={saId} value={saId}>
                                                            {describeTenantSuperAdminOption(sa).primary}
                                                        </SelectItem>
                                                    );
                                                })
                                                : tenantsGlobales.map(tg => {
                                                    const tgId = resolveEntityPublicId(tg);
                                                    return (
                                                        <SelectItem key={tgId} value={tgId}>
                                                            {tg.codigoJerarquia
                                                                ? `${tg.codigoJerarquia} · ${tg.razon_social ?? tg.titulo ?? tgId}`
                                                                : (tg.razon_social ?? tg.titulo ?? tgId)}
                                                        </SelectItem>
                                                    );
                                                })}
                                        </SelectContent>
                                    </Select>
                                </div>
                                </>)}
                            </div>
                        )}

                        {updateError && (
                            <p className="text-sm text-destructive">
                                Error: {updateError.message}
                            </p>
                        )}
                    </div>
                    </fieldset>

                    <DialogFooter className="pt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                        {onDeactivate ? (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        className="sm:mr-auto"
                                        disabled={isUpdating || isDeactivating || bloqueo.soloLectura}
                                    >
                                        {isDeactivating ? (
                                            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Desactivando…</>
                                        ) : (
                                            <><UserX className="h-4 w-4 mr-2" /> Desactivar usuario</>
                                        )}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>¿Desactivar este usuario?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            El usuario <strong>{usuario?.correo}</strong> quedará inactivo
                                            (estado deshabilitado) y dejará de aparecer en listados activos.
                                            No se borra el registro de la base de datos.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                        <AlertDialogAction
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                            onClick={async () => {
                                                const uid = normalizePublicIdForApi(resolveEntityPublicId(usuario));
                                                if (!uid) return;
                                                await onDeactivate(uid);
                                                onClose();
                                            }}
                                        >
                                            Desactivar
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        ) : (
                            <span className="hidden sm:block sm:flex-1" />
                        )}
                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose} disabled={isUpdating || isDeactivating}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={bloqueo.soloLectura || isUpdating || isDeactivating || loadingRoles || (!rolBloqueado && form.parametrizarTenant && !form.tenantDestinoId)}>
                                {isUpdating
                                    ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Guardando...</>
                                    : 'Guardar cambios'}
                            </Button>
                        </div>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
