import { useMemo, useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useCierreAltaVigente } from '@/app/hooks/acceso/useCierreAltaVigente';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { esAlcanceSuperAdminOTenantGlobal } from '@/app/services/acceso/alcanceUsuarios';
import {
  FORMULARIO_USUARIO_SUPERADMIN_VACIO,
  construirAltaUsuarioSuperAdmin,
  mensajeErrorApi,
  mensajeSinTenantDestino,
  tenantSuperAdminDesdeUrl,
  tenantSuperAdminIdDesdeToken,
  type FormularioUsuarioSuperAdmin,
} from '@/app/services/acceso/altaUsuarioTenant';
import {
  getTenantsSuperAdmin,
  filtrarTenantsSuperAdminDestinoRegistro,
  resolverTenantSuperAdminIdDesdeJwtScope,
  type CreateUsuarioSuperAdminData,
  type TenantSuperAdminOption,
} from '@/app/services/tenantUsuariosService';
import { useAuth } from '@/app/providers/AuthProvider';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';

interface OpcionesUsuarioSuperAdmin {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateUsuarioSuperAdminData) => Promise<unknown>;
  scope: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO';
  diosUserExists: boolean;
  onSincronizarGlobalCanReferir?: (canReferir: boolean) => Promise<unknown>;
}

/**
 * Formulario de alta de usuario SuperAdmin: resuelve la rama destino (JWT, URL o única disponible),
 * envía el alta y sincroniza la preferencia de referidos.
 * @param opciones Estado del diálogo, alcance y acciones del contenedor.
 */
export function useUsuarioSuperAdminForm({
  open,
  onClose,
  onSubmit,
  scope,
  diosUserExists,
  onSincronizarGlobalCanReferir,
}: OpcionesUsuarioSuperAdmin) {
  const { token, user } = useAuth();
  const [form, setForm] = useState<FormularioUsuarioSuperAdmin>(FORMULARIO_USUARIO_SUPERADMIN_VACIO);
  const [publicTenants, setPublicTenants] = useState<TenantSuperAdminOption[]>([]);
  const [loadingPublicTenants, setLoadingPublicTenants] = useState(false);
  const [publicTenantsError, setPublicTenantsError] = useState(false);

  const tenantSuperAdminIdFromScope = useMemo(
    () => resolverTenantSuperAdminIdDesdeJwtScope(token, user),
    [token, user],
  );

  const bajoTenantSuperAdminIdPublico = useMemo(() => {
    if (token) return null;
    const raw = tenantSuperAdminDesdeUrl(globalThis.location?.search || '');
    return raw ? normalizePublicIdForApi(raw) : null;
  }, [token]);

  const tenantSuperAdminIdFromJwt = useMemo(() => {
    if (tenantSuperAdminIdFromScope) return tenantSuperAdminIdFromScope;

    const fromUser = String(
      user?.tenantSuperAdminId ||
      user?.auth?.tenantScope?.tenantSuperAdminId ||
      ''
    ).trim();

    if (fromUser) return fromUser;
    return tenantSuperAdminIdDesdeToken(token);
  }, [token, user, tenantSuperAdminIdFromScope]);

  const puedeListarTenants = !token || esAlcanceSuperAdminOTenantGlobal(scope);

  // Reinicios e indicadores de carga durante el render (no en el efecto de abajo).
  useAjustarAlCambiar(
    [open, token, scope, tenantSuperAdminIdFromJwt, tenantSuperAdminIdFromScope, bajoTenantSuperAdminIdPublico],
    () => {
      if (!open) {
        setForm(FORMULARIO_USUARIO_SUPERADMIN_VACIO);
        setPublicTenantsError(false);
        // Una respuesta descartada ya no apaga su indicador.
        setLoadingPublicTenants(false);
        return;
      }
      if (!puedeListarTenants) {
        setPublicTenants([]);
        setPublicTenantsError(false);
        setLoadingPublicTenants(false);
        return;
      }
      setLoadingPublicTenants(true);
      setPublicTenantsError(false);
    },
    { incluirMontaje: true },
  );

  useEffect(() => {
    if (!open || !puedeListarTenants) return;

    // Al cerrar o cambiar de sesión se descarta la respuesta en curso: no debe escribir sobre el formulario nuevo.
    let vigente = true;
    getTenantsSuperAdmin(
      Boolean(token),
      bajoTenantSuperAdminIdPublico
        ? { bajoTenantSuperAdminId: bajoTenantSuperAdminIdPublico }
        : undefined,
    )
      .then((res) => {
        if (!vigente) return;
        const tenantsRaw = Array.isArray(res?.tenants) ? res.tenants : [];
        const tenants = filtrarTenantsSuperAdminDestinoRegistro(tenantsRaw, {
          token,
          tenantScopeSaId: tenantSuperAdminIdFromScope,
        });
        setPublicTenants(tenants);

        const jwtNorm = normalizePublicIdForApi(
          tenantSuperAdminIdFromScope || tenantSuperAdminIdFromJwt,
        );
        if (jwtNorm && tenants.some((t) => resolveEntityPublicId(t) === jwtNorm)) {
          setForm((prev) => ({ ...prev, tenantSuperAdminId: jwtNorm }));
        } else if (tenants.length === 1) {
          setForm((prev) => ({
            ...prev,
            tenantSuperAdminId: resolveEntityPublicId(tenants[0]),
          }));
        }
      })
      .catch(() => {
        if (!vigente) return;
        setPublicTenants([]);
        setPublicTenantsError(true);
      })
      .finally(() => { if (vigente) setLoadingPublicTenants(false); });
    return () => { vigente = false; };
  }, [open, token, scope, puedeListarTenants, tenantSuperAdminIdFromJwt, tenantSuperAdminIdFromScope, bajoTenantSuperAdminIdPublico]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSelect = (field: keyof FormularioUsuarioSuperAdmin) => (value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const cambiarPuedeReferir = (checked: boolean) => {
    setForm(prev => ({ ...prev, canReferir: checked }));
  };

  const capturarCierre = useCierreAltaVigente({ open, onClose });
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    const cerrarAlConfirmar = capturarCierre();
    e.preventDefault();
    const payload = construirAltaUsuarioSuperAdmin(form);

    const tenantDestino = normalizePublicIdForApi(form.tenantSuperAdminId);
    const esBootstrapDiosPublico =
      !token &&
      !diosUserExists &&
      !loadingPublicTenants &&
      !publicTenantsError &&
      publicTenants.length === 0;

    if (!tenantDestino && !esBootstrapDiosPublico) {
      toast.error(mensajeSinTenantDestino(loadingPublicTenants, publicTenants.length, token));
      return;
    }

    if (tenantDestino) {
      payload.tenantSuperAdminId = tenantDestino;
    }
    try {
      const result = await onSubmit(payload);
      // El hook notifica una sola vez y devuelve undefined si la identidad ya cambio.
      if (result) cerrarAlConfirmar();
    } catch (err) {
      toast.error(mensajeErrorApi(err, 'No se pudo crear el usuario SuperAdmin.'));
    }
  };

  const handleSincronizarGlobalCanReferir = async (canReferir: boolean) => {
    if (!onSincronizarGlobalCanReferir) return;
    try {
      const result = await onSincronizarGlobalCanReferir(canReferir) as { msg?: string; message?: string } | undefined;
      const msg =
        String(result?.msg || result?.message || '').trim() ||
        'Preferencia de referidos sincronizada en todos los tenants.';
      toast.success(msg);
    } catch (err) {
      toast.error(mensajeErrorApi(err, 'No se pudo sincronizar referidos globalmente.'));
    }
  };

  return {
    token,
    form,
    handleChange,
    handleSelect,
    cambiarPuedeReferir,
    handleSubmit,
    handleSincronizarGlobalCanReferir,
    publicTenants,
    loadingPublicTenants,
    publicTenantsError,
    tenantSuperAdminIdFromScope,
    tenantSuperAdminIdFromJwt,
    muestraSelectorTenant: !token || esAlcanceSuperAdminOTenantGlobal(scope),
  };
}
