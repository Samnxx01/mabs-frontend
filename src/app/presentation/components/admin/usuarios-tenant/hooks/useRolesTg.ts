import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { cargarRolesTg, eliminarRolTg, guardarRolTg } from '@/app/services/rolesTenantService';
import {
  FORMULARIO_ROL_TG_VACIO,
  construirPayloadRolTg,
  formularioDesdeRolTg,
  idReferenciaRol,
  validarFormularioRolTg,
  type FormularioRolTg,
  type RolGlobalTg,
  type TenantSuperAdminPadre,
} from '@/app/services/rolesTgFormulario';

/** Tiempo durante el cual se reutiliza el catálogo al reabrir el diálogo. */
const VIGENCIA_CATALOGO_MS = 60_000;

/**
 * Estado, carga y acciones del catálogo de roles Tenant Global.
 * @param open Indica si el diálogo está abierto.
 * @returns Roles TG, padres disponibles, formulario y acciones de guardar y eliminar.
 */
export function useRolesTg(open: boolean) {
  const [roles, setRoles] = useState<RolGlobalTg[]>([]);
  const [tenantsSuperAdmin, setTenantsSuperAdmin] = useState<TenantSuperAdminPadre[]>([]);
  const [form, setForm] = useState<FormularioRolTg>(FORMULARIO_ROL_TG_VACIO);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState('');
  const rolesTg = useMemo(() => roles.filter((r) => r.tipoAlcance === 'TENANT_GLOBAL'), [roles]);
  const padres = useMemo(() => tenantsSuperAdmin.filter((r) => r.tenantSuperAdminId), [tenantsSuperAdmin]);

  const ultimaCargaRef = useRef(0);
  const cargar = useCallback(async () => {
    ultimaCargaRef.current = Date.now();
    setLoading(true);
    try {
      const { rolesGlobales, tenantSuperAdmins } = await cargarRolesTg();
      setRoles(rolesGlobales as RolGlobalTg[]);
      setTenantsSuperAdmin(tenantSuperAdmins as TenantSuperAdminPadre[]);
    } catch (e) {
      // Un fallo no cuenta como carga reciente: reabrir vuelve a intentarlo.
      ultimaCargaRef.current = 0;
      toast.error(e instanceof Error ? e.message : 'No se pudieron cargar los roles TG');
    } finally {
      setLoading(false);
    }
  }, []);

  // Al cerrar se descarta el borrador (durante el render, no en el efecto).
  useAjustarAlCambiar([open], () => {
    if (!open) setForm(FORMULARIO_ROL_TG_VACIO);
  }, { incluirMontaje: true });

  // Reutiliza los datos recientes al reabrir.
  useEffect(() => {
    if (open && Date.now() - ultimaCargaRef.current >= VIGENCIA_CATALOGO_MS) void cargar();
  }, [open, cargar]);

  /** Carga un rol en el formulario para editarlo. */
  const editar = (rol: RolGlobalTg): void => setForm(formularioDesdeRolTg(rol));

  /** Descarta el borrador. */
  const cancelarEdicion = (): void => setForm(FORMULARIO_ROL_TG_VACIO);

  /** Crea o actualiza el rol del formulario. */
  const guardar = async () => {
    const error = validarFormularioRolTg(form);
    if (error) return void toast.error(error);
    setSaving(true);
    try {
      await guardarRolTg(form.id, construirPayloadRolTg(form));
      toast.success(form.id ? 'Rol TG actualizado' : 'Rol TG creado');
      setForm(FORMULARIO_ROL_TG_VACIO);
      await cargar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el rol TG');
    } finally {
      setSaving(false);
    }
  };

  /** Elimina un rol tras confirmación. */
  const eliminar = async (rol: RolGlobalTg) => {
    const id = idReferenciaRol(rol);
    if (!id || !window.confirm(`¿Eliminar ${rol.nombre}?`)) return;
    setDeleting(id);
    try {
      await eliminarRolTg(id);
      toast.success('Rol TG eliminado');
      await cargar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar');
    } finally {
      setDeleting('');
    }
  };

  return {
    rolesTg,
    padres,
    form,
    setForm,
    loading,
    saving,
    deleting,
    cargar,
    editar,
    cancelarEdicion,
    guardar,
    eliminar,
  };
}
