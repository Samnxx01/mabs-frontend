import { useState, useEffect, type FormEvent } from 'react';
import { listarRolesCorporativos } from '@/app/services/rolesTenantService';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { useAuth } from '@/app/providers/AuthProvider';
import { esCuentaPropia } from '@/app/services/acceso/cuentaPropia';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import {
  cambiosRolCorporativo,
  rolesCorporativosUnicos,
  type RolCorporativoOpcion,
} from '@/app/services/rolCorporativoEdicion';

interface OpcionesRolCorporativoEdit {
  open: boolean;
  onClose: () => void;
  usuario: { iud?: string; _id?: string; correo: string; rol?: string } | null;
  onSave: (id: string, data: Record<string, string>) => Promise<void>;
}

/**
 * Edición del rol y la contraseña de un usuario corporativo.
 * @param opciones Estado del diálogo, usuario editado y guardado.
 * @returns Roles disponibles, borrador, bloqueo del formulario y envío.
 */
export function useRolCorporativoEdit({ open, onClose, usuario, onSave }: OpcionesRolCorporativoEdit) {
  const [roles, setRoles] = useState<RolCorporativoOpcion[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [form, setForm] = useState({ rol: '', password: '' });
  const { user: sesion } = useAuth();
  const rolBloqueado = esCuentaPropia(sesion, usuario);
  // Mientras este formulario está abierto, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario(
    'USUARIO_TENANT',
    normalizePublicIdForApi(resolveEntityPublicId(usuario)),
    open && Boolean(usuario),
  );

  // Cargar roles corporativos y pre-rellenar form al abrir
  useAjustarAlCambiar([open, usuario], () => {
    if (!open || !usuario) return;
    setForm({ rol: usuario.rol ?? '', password: '' });
    setLoadingRoles(true);
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open || !usuario) return;

    listarRolesCorporativos()
      .then((data) => setRoles(rolesCorporativosUnicos(data)))
      .catch(() => setRoles([]))
      .finally(() => setLoadingRoles(false));
  }, [open, usuario]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const id = normalizePublicIdForApi(resolveEntityPublicId(usuario));
    if (!id) return;

    const body = cambiosRolCorporativo(form, usuario?.rol);
    if (rolBloqueado) delete body.rol;
    if (!Object.keys(body).length) return;
    try {
      await onSave(id, body);
    } catch {
      return; // Quien guarda ya muestra el motivo; el diálogo sigue abierto.
    }
    onClose();
  };

  const cambiarRol = (rol: string) => setForm(f => ({ ...f, rol }));
  const cambiarPassword = (password: string) => setForm(f => ({ ...f, password }));

  return { roles, loadingRoles, form, cambiarRol, cambiarPassword, bloqueo, rolBloqueado, handleSubmit };
}
