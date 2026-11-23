import { useState } from 'react';
import { toast } from 'react-toastify';
import { getJerarquiaUsuarios, type JerarquiaResponse } from '@/app/services/tenantUsuariosService';
import { putSeguridadPruebasActualizarRegistro } from '@/app/services/admin/gestionRutasService';
import {
  buildJerarquiaUsuariosListaParaModal,
  type JerarquiaUsuariosListaMeta,
} from '@/app/presentation/utils/jerarquiaUsuariosFlatten';
import { contarUsuariosPoolJerarquia } from '@/app/presentation/utils/gestionRutasOrganigramaTree';

/**
 * Estado y acciones del modal de usuarios por jerarquía de Gestión de Rutas:
 * carga del organigrama, búsqueda y edición de un usuario (correo, rol, contraseña).
 * Las llamadas HTTP van por los servicios; el componente solo pinta el modal.
 */
export function useGestionRutasUsuarios() {
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [usuariosJerarquiaMeta, setUsuariosJerarquiaMeta] = useState<JerarquiaUsuariosListaMeta | null>(null);
  const [jerarquiaUsuariosRaw, setJerarquiaUsuariosRaw] = useState<JerarquiaResponse | null>(null);
  const [usuariosLoading, setUsuariosLoading] = useState(false);
  const [usuarioSearch, setUsuarioSearch] = useState('');
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [userEditForm, setUserEditForm] = useState({ correo: '', password: '', rol: '' });
  const [userEditSaving, setUserEditSaving] = useState(false);

  /** Carga la jerarquía de usuarios; sin `force` reutiliza la ya cargada. */
  const cargarUsuariosJerarquia = async (force = false): Promise<void> => {
    if (!force && jerarquiaUsuariosRaw) return;
    setUsuariosLoading(true);
    try {
      const jerarquia = await getJerarquiaUsuarios();
      const { meta } = buildJerarquiaUsuariosListaParaModal(jerarquia);
      setJerarquiaUsuariosRaw(jerarquia);
      setUsuariosJerarquiaMeta({
        ...meta,
        total: contarUsuariosPoolJerarquia(jerarquia),
      });
      if (!meta.total) {
        toast.info(meta.mensajeAlcance);
      }
    } catch (error) {
      console.error('Error cargando usuarios por jerarquía:', error);
      toast.error(
        error instanceof Error
          ? error.message.replace(/^\[\d+\]\s*/, '')
          : 'Error cargando usuarios de la jerarquía',
      );
      setJerarquiaUsuariosRaw(null);
      setUsuariosJerarquiaMeta(null);
    } finally {
      setUsuariosLoading(false);
    }
  };

  /** Abre el modal, limpia búsqueda y edición, y recarga la jerarquía. */
  const openUserModal = async (): Promise<void> => {
    setIsUserModalOpen(true);
    setUsuarioSearch('');
    setEditingUser(null);
    await cargarUsuariosJerarquia(true);
  };

  /** Prepara el formulario de edición con los datos del usuario elegido. */
  const openEditUser = (u: any): void => {
    setEditingUser(u);
    setUserEditForm({
      correo: String(u?.correo || u?.email || ''),
      password: '',
      rol: String(u?.rol || ''),
    });
  };

  /** Guarda los cambios del usuario en edición y recarga la jerarquía. */
  const handleSaveUser = async (): Promise<void> => {
    if (!editingUser) return;
    const id = String(editingUser?._id || editingUser?.iud || editingUser?.id || '');
    if (!id) { toast.error('Sin ID de usuario'); return; }
    const body: Record<string, string> = {};
    if (userEditForm.correo) body.correo = userEditForm.correo;
    if (userEditForm.password) body.password = userEditForm.password;
    if (userEditForm.rol) body.rol = userEditForm.rol;
    setUserEditSaving(true);
    try {
      await putSeguridadPruebasActualizarRegistro(id, body);
      toast.success('Usuario actualizado');
      setEditingUser(null);
      await cargarUsuariosJerarquia(true);
    } catch (e: any) {
      toast.error(String(e?.message || 'Error al actualizar'));
    } finally {
      setUserEditSaving(false);
    }
  };

  return {
    isUserModalOpen,
    setIsUserModalOpen,
    usuariosJerarquiaMeta,
    jerarquiaUsuariosRaw,
    usuariosLoading,
    usuarioSearch,
    setUsuarioSearch,
    editingUser,
    setEditingUser,
    userEditForm,
    setUserEditForm,
    userEditSaving,
    cargarUsuariosJerarquia,
    openUserModal,
    openEditUser,
    handleSaveUser,
  };
}
