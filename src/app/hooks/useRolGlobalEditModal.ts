import React, { useState, useEffect, useRef } from 'react';
import { esAlcanceSuperAdmin } from '@/app/services/acceso/alcanceUsuarios';
import { listarRolesAdmin, listarRolesGlobalesTenantGlobalActivos } from '@/app/services/rolesTenantService';
import { getJerarquiaUsuarios, getTenantsSuperAdmin, type TenantGlobalInfo, type TenantSuperAdminOption } from '@/app/services/tenantUsuariosService';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { useAuth } from '@/app/providers/AuthProvider';
import { esCuentaPropia } from '@/app/services/acceso/cuentaPropia';

export interface RolGlobalEditModalProps {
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

/** Fila de la jerarquía de usuarios: los identificadores y el correo pueden venir con distintos nombres según el nivel. */
interface FilaUsuarioJerarquia {
    iud?: unknown;
    _id?: unknown;
    id?: unknown;
    correo?: unknown;
    email?: unknown;
    nombre?: unknown;
    usuarioPrincipalRol?: unknown;
    principalPadreId?: unknown;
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

/** Coordina cat?logos, bloqueo, selecci?n de tenant y env?o del formulario de usuario. */
export function useRolGlobalEditModal({ open, onClose, usuario, tenantGlobalActual, scope, permitirUsuarioPrincipal = false, onSave }: RolGlobalEditModalProps) {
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
    const { user: sesion } = useAuth();
    const rolBloqueado = esCuentaPropia(sesion, usuario);
    // Mientras este formulario está abierto, queda bloqueado para el resto de usuarios.
    const bloqueo = useBloqueoFormulario('USUARIO_TENANT', normalizePublicIdForApi(usuarioId), open && Boolean(usuario));
    const usuarioRef = useRef(usuario);
    useEffect(() => { usuarioRef.current = usuario; }, [usuario]); // Última versión, guardada en un efecto y no durante el render.
    const tenantGlobalActualRef = useRef(tenantGlobalActual);
    useEffect(() => { tenantGlobalActualRef.current = tenantGlobalActual; }, [tenantGlobalActual]); // Última versión, guardada en un efecto y no durante el render.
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
        let activo = true;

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
        listarRolesAdmin()
            .then((lista: RolOpcion[]) => {
                if (activo) setRoles(lista);
            })
            .catch(() => { if (activo) setRoles([]); })
            .finally(() => { if (activo) setLoadingRoles(false); });

        if (esAlcanceSuperAdmin(scope)) {
            setLoadingTenants(true);
            getTenantsSuperAdmin(true)
                .then((res) => { if (activo) setTenantsSuperAdmin(res.tenants); })
                .catch(() => { if (activo) setTenantsSuperAdmin([]); })
                .finally(() => { if (activo) setLoadingTenants(false); });
        }
        // Cambiar usuario/alcance o cerrar invalida ambas cargas de esta apertura.
        return () => { activo = false; };
    }, [open, usuarioId, scope]);

    // Lee de la consulta si el usuario ya está marcado como principal y deja el check así al abrir.
    // Al abrir o cambiar de usuario se descarta lo persistido anterior durante el render.
    const [claveUsuario, setClaveUsuario] = useState<{ open: boolean; usuarioId: string } | null>(null);
    if (!claveUsuario || claveUsuario.open !== open || claveUsuario.usuarioId !== usuarioId) {
        setClaveUsuario({ open, usuarioId });
        if (open && usuarioId) {
            setPrincipalPersistido(null);
            setPadreInfo(null);
        }
    }
    useEffect(() => {
        if (!open || !usuarioId) return;
        let activo = true;
        getJerarquiaUsuarios({ forceRefresh: true })
            .then((res) => {
                if (!activo) return;
                const filas = [
                    ...(res?.usuariosPorNivel?.sa ?? []),
                    ...(res?.usuariosPorNivel?.tg ?? []),
                    ...(res?.usuariosPorNivel?.tc ?? []),
                ] as FilaUsuarioJerarquia[];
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

    // Al abrir o activar el catálogo de roles globales se marca la carga durante el render (también al montar).
    const [claveRolesGlobales, setClaveRolesGlobales] = useState<{ open: boolean; usar: boolean } | null>(null);
    if (!claveRolesGlobales || claveRolesGlobales.open !== open || claveRolesGlobales.usar !== usarRolesGlobales) {
        setClaveRolesGlobales({ open, usar: usarRolesGlobales });
        if (open && usarRolesGlobales) setLoadingRolesGlobales(true);
    }
    useEffect(() => {
        if (!open || !usarRolesGlobales) return;
        let activo = true;
        listarRolesGlobalesTenantGlobalActivos()
            .then((lista) => {
                if (!activo) return;
                setRolesGlobales(lista as RolGlobalCatalogo[]);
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
        if (!rolBloqueado && !usarRolesGlobales && form.rol && form.rol !== (usuario?.rol ?? '')) body.rol = form.rol;
        if (form.password.trim()) body.password = form.password.trim();
        // Solo se envía si cambió: marcarlo quita la marca de principal a los demás del mismo rol y tenant.
        if (permitirUsuarioPrincipal && form.usuarioPrincipal !== (principalPersistido ?? Boolean(usuario?.usuarioPrincipalRol))) {
            body.usuarioPrincipal = String(form.usuarioPrincipal);
        }
        // Siempre enviar el tenant seleccionado. Aunque visualmente sea el actual,
        // el backend debe poder reparar/materializar relaciones históricas faltantes.
        // En la propia cuenta el tenant no se envía: cambiarlo cambiaría el rol y el servidor lo rechaza.
        if (!rolBloqueado && esAlcanceSuperAdmin(scope) && form.parametrizarTenant && form.tenantDestinoId) {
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
        try {
            await onSave(normalizePublicIdForApi(id), body);
        } catch {
            return; // Quien guarda ya muestra el motivo; el diálogo sigue abierto.
        }
        onClose();
    };

    const tgLabel = tenantGlobalActual?.razon_social ?? tenantGlobalActual?.titulo ?? null;

    return { rolBloqueado, roles, loadingRoles, loadingRolesGlobales, tenantsSuperAdmin, loadingTenants,
        mostrarPassword, setMostrarPassword, padreInfo, form, setForm, bloqueo,
        usarRolesGlobales, rolesGlobalesDestino, handleSubmit, tgLabel };
}
