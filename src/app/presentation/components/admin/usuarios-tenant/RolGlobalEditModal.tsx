import React, { useState, useEffect } from 'react';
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
import { Loader2, Globe, UserCog, UserX } from 'lucide-react';
import { apiFetch } from '@/app/services/api';
import {
    describeTenantSuperAdminOption,
    getTenantsSuperAdmin,
    type TenantGlobalInfo,
    type TenantSuperAdminOption,
} from '@/app/services/tenantUsuariosService';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';

interface RolGlobalEditModalProps {
    open: boolean;
    onClose: () => void;
    usuario: {
        iud?: string;
        _id?: string;
        correo: string;
        rol?: string;
        nivel?: 'SA' | 'TG' | 'TC';
        tenantSuperAdminId?: string | null;
        tenantGlobalId?: string | null;
        perfil?: { tenantSuperAdminId?: string | null; tenantGlobalId?: string | null } | null;
    } | null;
    tenantsGlobales?: TenantGlobalInfo[];
    tenantGlobalActual?: { iud?: string; _id?: string; razon_social?: string | null; titulo?: string | null } | null;
    scope: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO';
    onSave: (id: string, data: Record<string, string>) => Promise<void>;
    onDeactivate?: (id: string) => Promise<void>;
    isUpdating?: boolean;
    isDeactivating?: boolean;
    updateError?: Error | null;
}

interface RolOpcion {
    nombreRol: string;
    estado: boolean;
}

interface FormState {
    rol: string;
    password: string;
    tenantDestinoTipo: 'SA' | 'TG';
    tenantDestinoId: string;
    parametrizarTenant: boolean;
}

export const RolGlobalEditModal = ({
    open,
    onClose,
    usuario,
    tenantsGlobales = [],
    tenantGlobalActual,
    scope,
    onSave,
    onDeactivate,
    isUpdating = false,
    isDeactivating = false,
    updateError,
}: RolGlobalEditModalProps): React.ReactElement => {
    const [roles, setRoles] = useState<RolOpcion[]>([]);
    const [tenantsSuperAdmin, setTenantsSuperAdmin] = useState<TenantSuperAdminOption[]>([]);
    const [loadingRoles, setLoadingRoles] = useState(false);
    const [loadingTenants, setLoadingTenants] = useState(false);
    const [form, setForm] = useState<FormState>({
        rol: '',
        password: '',
        tenantDestinoTipo: 'TG',
        tenantDestinoId: '',
        parametrizarTenant: false,
    });

    // Cargar roles y pre-rellenar form al abrir
    useEffect(() => {
        if (!open || !usuario) return;

        const tenantSuperAdminActual = normalizePublicIdForApi(
            usuario.tenantSuperAdminId ?? usuario.perfil?.tenantSuperAdminId,
        );
        const tenantGlobalActualId = normalizePublicIdForApi(
            usuario.tenantGlobalId ?? usuario.perfil?.tenantGlobalId ?? resolveEntityPublicId(tenantGlobalActual),
        );
        const tipoActual: 'SA' | 'TG' = usuario.nivel === 'SA' || tenantSuperAdminActual ? 'SA' : 'TG';
        setForm({
            rol: usuario.rol ?? '',
            password: '',
            tenantDestinoTipo: tipoActual,
            tenantDestinoId: tipoActual === 'SA' ? tenantSuperAdminActual : tenantGlobalActualId,
            parametrizarTenant: false,
        });

        setLoadingRoles(true);
        apiFetch('/api/seguridad/roles/admin', { method: 'GET' })
            .then((res: any) => {
                const lista: RolOpcion[] = Array.isArray(res?.roles) ? res.roles : [];
                setRoles(lista);
            })
            .catch(() => setRoles([]))
            .finally(() => setLoadingRoles(false));

        if (scope === 'SUPER_ADMIN') {
            setLoadingTenants(true);
            getTenantsSuperAdmin(true)
                .then((res) => setTenantsSuperAdmin(res.tenants))
                .catch(() => setTenantsSuperAdmin([]))
                .finally(() => setLoadingTenants(false));
        }
    }, [open, usuario, scope, tenantGlobalActual]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const id = resolveEntityPublicId(usuario);
        if (!id) return;

        const body: Record<string, string> = {};
        if (form.rol && form.rol !== (usuario?.rol ?? '')) body.rol = form.rol;
        if (form.password.trim()) body.password = form.password.trim();
        // Siempre enviar el tenant seleccionado. Aunque visualmente sea el actual,
        // el backend debe poder reparar/materializar relaciones históricas faltantes.
        if (scope === 'SUPER_ADMIN' && form.parametrizarTenant && form.tenantDestinoId) {
            body.parametrizarTenant = 'true';
            body.tenantDestinoTipo = form.tenantDestinoTipo;
            if (form.tenantDestinoTipo === 'SA') {
                body.tenantSuperAdminId = normalizePublicIdForApi(form.tenantDestinoId);
            } else {
                body.tenantGlobalId = normalizePublicIdForApi(form.tenantDestinoId);
            }
        }

        if (!Object.keys(body).length) return;
        await onSave(normalizePublicIdForApi(id), body);
        onClose();
    };

    const tgLabel = tenantGlobalActual?.razon_social ?? tenantGlobalActual?.titulo ?? null;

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
                    <div className="py-4 space-y-4">

                        {/* Usuario */}
                        <div className="rounded-md bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">{usuario?.correo}</span>
                            {usuario?.rol && (
                                <span className="ml-2 text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                                    {usuario.rol}
                                </span>
                            )}
                        </div>

                        {/* Selector de Rol */}
                        <div className="space-y-2">
                            <Label>Rol Global</Label>
                            {loadingRoles ? (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Cargando roles...
                                </div>
                            ) : (
                                <Select value={form.rol} onValueChange={v => setForm(f => ({ ...f, rol: v }))}>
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

                        {/* Nueva contraseña */}
                        <div className="space-y-2">
                            <Label htmlFor="rg-password">
                                Nueva contraseña
                                <span className="ml-1 text-xs text-muted-foreground">(opcional, mín. 6)</span>
                            </Label>
                            <Input
                                id="rg-password"
                                name="password"
                                type="password"
                                placeholder="Dejar vacío para no cambiar"
                                value={form.password}
                                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                                minLength={6}
                            />
                        </div>

                        {/* Reasignar Tenant Global — solo SUPER_ADMIN */}
                        {scope === 'SUPER_ADMIN' && (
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
                                            <SelectValue placeholder={loadingTenants ? 'Cargando tenants...' : 'Selecciona un tenant'} />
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

                    <DialogFooter className="pt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                        {onDeactivate ? (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        className="sm:mr-auto"
                                        disabled={isUpdating || isDeactivating}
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
                            <Button type="submit" disabled={isUpdating || isDeactivating || loadingRoles || (form.parametrizarTenant && !form.tenantDestinoId)}>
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
