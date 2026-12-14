import { useState, useEffect, useRef, type FormEvent } from 'react';
import { esAlcanceSuperAdmin } from '@/app/services/acceso/alcanceUsuarios';
import { listarRolesAdmin, listarRolesGlobalesTenantGlobalActivos } from '@/app/services/rolesTenantService';
import { getJerarquiaUsuarios, getTenantsSuperAdmin, type TenantSuperAdminOption } from '@/app/services/tenantUsuariosService';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import type { RolGlobalEditModalProps, RolOpcion, RolGlobalCatalogo, FormState } from '@/app/types/admin/rolGlobalEditModal';

export function useRolGlobalEditModal({
    open,
    onClose,
    usuario,
    tenantGlobalActual,
    scope,
    permitirUsuarioPrincipal = false,
    onSave,
    onDeactivate,
}: RolGlobalEditModalProps) {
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
        listarRolesAdmin()
            .then((lista: RolOpcion[]) => {
                setRoles(lista);
            })
            .catch(() => setRoles([]))
            .finally(() => setLoadingRoles(false));

        if (esAlcanceSuperAdmin(scope)) {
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

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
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
        if (esAlcanceSuperAdmin(scope) && form.parametrizarTenant && form.tenantDestinoId) {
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

    const handleDeactivate = async () => {
        const uid = normalizePublicIdForApi(resolveEntityPublicId(usuario));
        if (!uid || !onDeactivate) return;
        await onDeactivate(uid);
        onClose();
    };
    return { roles, rolesGlobalesDestino, loadingRolesGlobales, tenantsSuperAdmin, loadingRoles, loadingTenants, mostrarPassword, setMostrarPassword, padreInfo, bloqueo, form, setForm, usarRolesGlobales, handleSubmit, handleDeactivate };
}
