import React, { useState, useEffect, useRef } from 'react';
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
import { apiFetch } from '@/app/services/api';
import { getJerarquiaUsuarios } from '@/app/services/tenantUsuariosService';
import {
    describeTenantSuperAdminOption,
    getTenantsSuperAdmin,
    type TenantGlobalInfo,
    type TenantSuperAdminOption,
} from '@/app/services/tenantUsuariosService';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';

interface RolGlobalEditModalProps {
    open: boolean;
    onClose: () => void;
    usuario: {
        iud?: string;
        _id?: string;
        correo: string;
        rol?: string;
        rolGlobal?: { iud?: string; _id?: string; nombre?: string | null; codigo?: string | null } | null;
        nivel?: 'SA' | 'TG' | 'TC';
        tenantSuperAdminId?: string | null;
        tenantGlobalId?: string | null;
        perfil?: { tenantSuperAdminId?: string | null; tenantGlobalId?: string | null } | null;
        /** Usuario principal (padre) entre los que comparten rol y tenant. */
        usuarioPrincipalRol?: boolean;
    } | null;
    tenantsGlobales?: TenantGlobalInfo[];
    tenantGlobalActual?: { iud?: string; _id?: string; razon_social?: string | null; titulo?: string | null } | null;
    scope: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO';
    /**
     * Mostrar "Usuario principal (padre)": solo con excepción (otros usuarios con el mismo rol y tenant)
     * y cuando quien edita es padre del tenant.
     */
    permitirUsuarioPrincipal?: boolean;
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

/** Rol del catálogo rolesglobales (GET /api/seguridad/roles-globales). */
interface RolGlobalCatalogo {
    _id?: string;
    iud?: string;
    codigo?: string;
    nombre?: string;
    tipoAlcance?: string;
    asignable?: boolean;
    estado?: boolean;
    tenantGlobal?: string | { _id?: string; iud?: string } | null;
}

interface FormState {
    rol: string;
    rolGlobalId: string;
    password: string;
    tenantDestinoTipo: 'SA' | 'TG';
    tenantDestinoId: string;
    parametrizarTenant: boolean;
    usuarioPrincipal: boolean;
}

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
    const [roles, setRoles] = useState<RolOpcion[]>([]);
    const [rolesGlobales, setRolesGlobales] = useState<RolGlobalCatalogo[]>([]);
    const [loadingRolesGlobales, setLoadingRolesGlobales] = useState(false);
    const [tenantsSuperAdmin, setTenantsSuperAdmin] = useState<TenantSuperAdminOption[]>([]);
    const [loadingRoles, setLoadingRoles] = useState(false);
    const [loadingTenants, setLoadingTenants] = useState(false);
    const [mostrarPassword, setMostrarPassword] = useState(false);
    // Estado de principal persistido en el servidor (la fila de la lista puede no traerlo).
    const [principalPersistido, setPrincipalPersistido] = useState<boolean | null>(null);
    // Usuario principal (padre) del que depende este usuario, si ya tiene uno: solo informativo.
    const [padreInfo, setPadreInfo] = useState<{ etiqueta: string } | null>(null);
    const usuarioId = resolveEntityPublicId(usuario);
    // Mientras este formulario está abierto, queda bloqueado para el resto de usuarios.
    const bloqueo = useBloqueoFormulario('USUARIO_TENANT', normalizePublicIdForApi(usuarioId), open && Boolean(usuario));
    const usuarioRef = useRef(usuario);
    usuarioRef.current = usuario;
    const tenantGlobalActualRef = useRef(tenantGlobalActual);
    tenantGlobalActualRef.current = tenantGlobalActual;
    const [form, setForm] = useState<FormState>({
        rol: '',
        rolGlobalId: '',
        password: '',
        tenantDestinoTipo: 'TG',
        tenantDestinoId: '',
        parametrizarTenant: false,
        usuarioPrincipal: false,
    });

    // Cargar roles y pre-rellenar form al abrir o al cambiar de usuario. Las props `usuario` y
    // `tenantGlobalActual` se leen por ref: un refresco de la lista cambia su referencia sin cambiar de
    // usuario, y reiniciar el formulario ahí borraba el check de reasignar tenant y lo ya escrito.
    useEffect(() => {
        const u = usuarioRef.current;
        const tgActual = tenantGlobalActualRef.current;
        if (!open || !u) return;

        setMostrarPassword(false);
        const tenantSuperAdminActual = normalizePublicIdForApi(
            u.tenantSuperAdminId ?? u.perfil?.tenantSuperAdminId,
        );
        const tenantGlobalActualId = normalizePublicIdForApi(
            u.tenantGlobalId ?? u.perfil?.tenantGlobalId ?? resolveEntityPublicId(tgActual),
        );
        const tipoActual: 'SA' | 'TG' = u.nivel === 'SA' || tenantSuperAdminActual ? 'SA' : 'TG';
        setForm({
            rol: u.rol ?? '',
            rolGlobalId: normalizePublicIdForApi(u.rolGlobal),
            password: '',
            tenantDestinoTipo: tipoActual,
            tenantDestinoId: tipoActual === 'SA' ? tenantSuperAdminActual : tenantGlobalActualId,
            // Persistido: si el usuario ya tiene tenant parametrizado en la consulta, el check llega marcado.
            parametrizarTenant: Boolean(
                tenantSuperAdminActual
                || normalizePublicIdForApi(u.tenantGlobalId ?? u.perfil?.tenantGlobalId)
                || u.nivel === 'SA'
                || u.nivel === 'TG',
            ),
            usuarioPrincipal: Boolean(u.usuarioPrincipalRol),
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, usuarioId, scope]);

    // Lee de la consulta si el usuario ya está marcado como principal y deja el check así al abrir.
    useEffect(() => {
        if (!open || !usuarioId) return;
        let activo = true;
        setPrincipalPersistido(null);
        setPadreInfo(null);
        getJerarquiaUsuarios({ forceRefresh: true })
            .then((res) => {
                if (!activo) return;
                const filas = [
                    ...(res?.usuariosPorNivel?.sa ?? []),
                    ...(res?.usuariosPorNivel?.tg ?? []),
                    ...(res?.usuariosPorNivel?.tc ?? []),
                ] as Array<Record<string, any>>;
                const actual = usuarioRef.current;
                const idActual = normalizePublicIdForApi(actual?.iud ?? actual?._id);
                const correoActual = String(actual?.correo ?? '').trim().toLowerCase();
                // Por id y, si el formato del id difiere entre listas, por correo (único por usuario).
                const fila = filas.find((u) => idActual && normalizePublicIdForApi(u.iud ?? u._id ?? u.id) === idActual)
                    ?? filas.find((u) => correoActual && String(u.correo ?? u.email ?? '').trim().toLowerCase() === correoActual);
                if (!fila) return;
                const esPrincipal = fila.usuarioPrincipalRol === true;
                setPrincipalPersistido(esPrincipal);
                setForm((current) => ({ ...current, usuarioPrincipal: esPrincipal }));
                // Si ya depende de un usuario principal, se informa de quién (el padre puede quedar fuera del alcance de la lista).
                const padreId = normalizePublicIdForApi(fila.principalPadreId);
                if (padreId) {
                    const padre = filas.find((u) => normalizePublicIdForApi(u.iud ?? u._id ?? u.id) === padreId);
                    const etiqueta = padre
                        ? String(padre.correo ?? padre.email ?? padre.nombre ?? '').trim()
                        : '';
                    setPadreInfo({ etiqueta: etiqueta || 'un usuario principal de un nivel superior' });
                }
            })
            .catch(() => { if (activo) setPrincipalPersistido(null); });
        return () => { activo = false; };
    }, [open, usuarioId]);

    // Con el check activo y destino TG, el rol se elige del catálogo rolesglobales.
    const usarRolesGlobales = form.parametrizarTenant && form.tenantDestinoTipo === 'TG';

    useEffect(() => {
        if (!open || !usarRolesGlobales) return;
        let activo = true;
        setLoadingRolesGlobales(true);
        apiFetch('/api/seguridad/roles-globales?tipoAlcance=TENANT_GLOBAL&incluirInactivos=false', { method: 'GET' })
            .then((res: unknown) => {
                if (!activo) return;
                const lista = (res as { rolesGlobales?: unknown })?.rolesGlobales;
                setRolesGlobales(Array.isArray(lista) ? (lista as RolGlobalCatalogo[]) : []);
            })
            .catch(() => { if (activo) setRolesGlobales([]); })
            .finally(() => { if (activo) setLoadingRolesGlobales(false); });
        return () => { activo = false; };
    }, [open, usarRolesGlobales]);

    // Solo roles TENANT_GLOBAL activos y asignables, vinculados al TG destino o aún sin vínculo.
    const rolesGlobalesDestino = rolesGlobales.filter((rol) => {
        if (rol.estado === false || rol.asignable === false) return false;
        if (rol.tipoAlcance && rol.tipoAlcance !== 'TENANT_GLOBAL') return false;
        const tgRol = normalizePublicIdForApi(rol.tenantGlobal);
        return !tgRol || !form.tenantDestinoId || tgRol === normalizePublicIdForApi(form.tenantDestinoId);
    });

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const id = resolveEntityPublicId(usuario);
        if (!id) return;

        const body: Record<string, string> = {};
        if (!usarRolesGlobales && form.rol && form.rol !== (usuario?.rol ?? '')) body.rol = form.rol;
        if (form.password.trim()) body.password = form.password.trim();
        // Solo se envía si cambió: marcarlo quita la marca de principal a los demás del mismo rol y tenant.
        if (permitirUsuarioPrincipal && form.usuarioPrincipal !== (principalPersistido ?? Boolean(usuario?.usuarioPrincipalRol))) {
            body.usuarioPrincipal = String(form.usuarioPrincipal);
        }
        // Siempre enviar el tenant seleccionado. Aunque visualmente sea el actual,
        // el backend debe poder reparar/materializar relaciones históricas faltantes.
        if (scope === 'SUPER_ADMIN' && form.parametrizarTenant && form.tenantDestinoId) {
            body.parametrizarTenant = 'true';
            body.tenantDestinoTipo = form.tenantDestinoTipo;
            if (form.tenantDestinoTipo === 'SA') {
                body.tenantSuperAdminId = normalizePublicIdForApi(form.tenantDestinoId);
            } else {
                body.tenantGlobalId = normalizePublicIdForApi(form.tenantDestinoId);
                if (form.rolGlobalId) body.rolGlobalId = normalizePublicIdForApi(form.rolGlobalId);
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
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Cargando roles globales...
                                    </div>
                                ) : (
                                    <>
                                        <Select value={form.rolGlobalId} onValueChange={v => setForm(f => ({ ...f, rolGlobalId: v }))}>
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
                            <Button type="submit" disabled={bloqueo.soloLectura || isUpdating || isDeactivating || loadingRoles || (form.parametrizarTenant && !form.tenantDestinoId)}>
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
