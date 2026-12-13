import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useCierreAltaVigente } from '@/app/hooks/acceso/useCierreAltaVigente';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { esAlcanceSuperAdmin } from '@/app/services/acceso/alcanceUsuarios';
import {
  FORMULARIO_USUARIO_GLOBAL_VACIO,
  construirAltaUsuarioGlobal,
  type FormularioUsuarioGlobal,
} from '@/app/services/acceso/altaUsuarioTenant';
import {
  getTenantsGlobalRegistro,
  getTenantsSuperAdmin,
  type CreateUsuarioGlobalData,
  type TenantGlobalRegistroItem,
  type TenantSuperAdminOption,
} from '@/app/services/tenantUsuariosService';
import { useAuth } from '@/app/providers/AuthProvider';
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';

interface OpcionesUsuarioGlobal {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateUsuarioGlobalData) => Promise<unknown>;
  scope: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO';
}

/**
 * Formulario de alta de usuario Tenant Global. Sin sesión, el SuperAdmin elige primero la rama y luego
 * el Tenant Global por la API jerárquica.
 * @param opciones Estado del diálogo, envío y alcance del usuario.
 */
export function useUsuarioGlobalForm({ open, onClose, onSubmit, scope }: OpcionesUsuarioGlobal) {
  const { token } = useAuth();
  const [form, setForm] = useState<FormularioUsuarioGlobal>(FORMULARIO_USUARIO_GLOBAL_VACIO);
  const [saJerarquiaOpciones, setSaJerarquiaOpciones] = useState<TenantSuperAdminOption[]>([]);
  const [saJerarquiaAncla, setSaJerarquiaAncla] = useState('');
  const [globalesJerarquia, setGlobalesJerarquia] = useState<TenantGlobalRegistroItem[]>([]);
  const [loadingSaJerarquia, setLoadingSaJerarquia] = useState(false);
  const [loadingGlobJerarquia, setLoadingGlobJerarquia] = useState(false);

  // Reinicios e indicadores de carga durante el render (no en los efectos): descartan el borrador al cerrar y
  // encienden la carga de la rama al abrir sin sesión como SuperAdmin.
  useAjustarAlCambiar([open, scope, token], () => {
    if (!open) {
      setForm(FORMULARIO_USUARIO_GLOBAL_VACIO);
      setSaJerarquiaAncla('');
      setGlobalesJerarquia([]);
      // Una respuesta descartada ya no apaga su indicador.
      setLoadingSaJerarquia(false);
      setLoadingGlobJerarquia(false);
      return;
    }
    if (!esAlcanceSuperAdmin(scope) || token) return;
    setLoadingSaJerarquia(true);
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open || !esAlcanceSuperAdmin(scope) || token) return;

    let vigente = true;
    getTenantsSuperAdmin(false)
      .then((res) => { if (vigente) setSaJerarquiaOpciones(Array.isArray(res?.tenants) ? res.tenants : []); })
      .catch(() => { if (vigente) setSaJerarquiaOpciones([]); })
      .finally(() => { if (vigente) setLoadingSaJerarquia(false); });
    return () => { vigente = false; };
  }, [open, scope, token]);

  useAjustarAlCambiar([open, scope, token, saJerarquiaAncla], () => {
    if (!open || !esAlcanceSuperAdmin(scope) || token) return;
    if (!saJerarquiaAncla.trim()) {
      setGlobalesJerarquia([]);
      setLoadingGlobJerarquia(false);
      return;
    }
    setLoadingGlobJerarquia(true);
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open || !esAlcanceSuperAdmin(scope) || token) return;
    const ancla = saJerarquiaAncla.trim();
    if (!ancla) return;
    // Solo la respuesta de la rama elegida: una anterior que llegue tarde no puede pisar la lista.
    let vigente = true;
    getTenantsGlobalRegistro(false, ancla)
      .then((res) => {
        if (vigente) setGlobalesJerarquia(Array.isArray(res?.tenantsGlobales) ? res.tenantsGlobales : []);
      })
      .catch(() => { if (vigente) setGlobalesJerarquia([]); })
      .finally(() => { if (vigente) setLoadingGlobJerarquia(false); });
    return () => { vigente = false; };
  }, [open, scope, token, saJerarquiaAncla]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSelect = (field: keyof FormularioUsuarioGlobal) => (value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  /** Al cambiar de rama se descarta el Tenant Global elegido. */
  const elegirRama = (ancla: string) => {
    setSaJerarquiaAncla(ancla);
    setForm((p) => ({ ...p, tenantGlobalId: '' }));
  };

  const capturarCierre = useCierreAltaVigente({ open, onClose });
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    const cerrarAlConfirmar = capturarCierre();
    e.preventDefault();
    const payload = construirAltaUsuarioGlobal(form);
    if (esAlcanceSuperAdmin(scope) && form.tenantGlobalId) {
      payload.tenantGlobalId = normalizePublicIdForApi(form.tenantGlobalId);
    }
    if (esAlcanceSuperAdmin(scope) && !payload.tenantGlobalId) {
      toast.error(
        !token && !saJerarquiaAncla.trim()
          ? 'Selecciona la rama Tenant SuperAdmin y luego el Tenant Global.'
          : 'Selecciona un Tenant Global.',
      );
      return;
    }
    try {
      const result = await onSubmit(payload);
      if (result) cerrarAlConfirmar();
    } catch {
      // error manejado en el hook
    }
  };

  return {
    token,
    form,
    handleChange,
    handleSelect,
    handleSubmit,
    elegirRama,
    saJerarquiaAncla,
    saJerarquiaOpciones,
    globalesJerarquia,
    loadingSaJerarquia,
    loadingGlobJerarquia,
  };
}
