import { useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { camposCambiados, esCuentaPropia } from '@/app/services/acceso/cuentaPropia';
import { getJerarquiaUsuarios, type JerarquiaResponse } from '@/app/services/tenantUsuariosService';
import { putSeguridadPruebasActualizarRegistro } from '@/app/services/admin/gestionRutasService';
import {
  buildJerarquiaUsuariosListaParaModal,
  type JerarquiaUsuariosListaMeta,
} from '@/app/presentation/utils/jerarquiaUsuariosFlatten';
import { contarUsuariosPoolJerarquia } from '@/app/presentation/utils/gestionRutasOrganigramaTree';

/**
 * Usuario que se edita en el modal: llega de la lista plana de la jerarquía o del árbol del organigrama,
 * por eso todos los campos de identificación y nombre son opcionales.
 */
export interface UsuarioEdicionRutas {
  iud?: string;
  _id?: string;
  id?: string;
  nombre?: string;
  correo?: string;
  email?: string;
  rol?: string | null;
}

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
  const [editingUser, setEditingUser] = useState<UsuarioEdicionRutas | null>(null);
  const [userEditForm, setUserEditForm] = useState({ correo: '', password: '', rol: '', rolBloqueado: false });
  const { user: sesion } = useAuth();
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
  const openEditUser = (u: UsuarioEdicionRutas): void => {
    setEditingUser(u);
    setUserEditForm({
      correo: String(u?.correo || u?.email || ''),
      password: '',
      rol: String(u?.rol || ''),
      rolBloqueado: esCuentaPropia(sesion, u),
    });
  };

  /** Guarda los cambios del usuario en edición y recarga la jerarquía. */
  const handleSaveUser = async (): Promise<void> => {
    if (!editingUser) return;
    const id = String(editingUser?._id || editingUser?.iud || editingUser?.id || '');
    if (!id) { toast.error('Sin ID de usuario'); return; }
    // Solo viaja lo que cambió respecto a lo mostrado; el rol propio nunca.
    const { rolBloqueado, correo, password, rol } = userEditForm;
    const body = camposCambiados({ correo, password, rol }, {
      correo: String(editingUser.correo || editingUser.email || ''),
      rol: String(editingUser.rol || ''),
    });
    if (rolBloqueado) delete body.rol;
    if (!Object.keys(body).length) { toast.info('No hay cambios que guardar.'); setEditingUser(null); return; }
    setUserEditSaving(true);
    try {
      await putSeguridadPruebasActualizarRegistro(id, body);
      toast.success('Usuario actualizado');
      setEditingUser(null);
      await cargarUsuariosJerarquia(true);
    } catch (e: unknown) {
      toast.error(String((e as Error)?.message || 'Error al actualizar'));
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
