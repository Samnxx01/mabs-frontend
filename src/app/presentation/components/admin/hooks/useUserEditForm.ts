/**
 * Estado y envío del formulario de edición de usuario.
 */
import React, { useState } from 'react';
import { toast } from 'react-toastify';
import type { UserEditModalProps } from '@/types/components';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { useAuth } from '@/app/providers/AuthProvider';
import { camposCambiados, esCuentaPropia, motivoDelError } from '@/app/services/acceso/cuentaPropia';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';

interface EditFormData {
    correo: string;
    rol: string;
}

export function useUserEditForm({
    open,
    onClose,
    onSave,
    user,
}: Pick<UserEditModalProps, 'open' | 'onClose' | 'onSave' | 'user'>) {
    // Mientras este formulario está abierto, queda bloqueado para el resto de usuarios.
    const bloqueo = useBloqueoFormulario('USUARIO_TENANT', normalizePublicIdForApi(resolveEntityPublicId(user)), open && Boolean(user));
    const { user: sesion } = useAuth();
    const rolBloqueado = esCuentaPropia(sesion, user);
    // El modal puede montarse ya abierto y con el usuario definido: el estado inicial debe salir de ellos,
    // porque el ajuste durante el render solo corre cuando `user` u `open` cambian después del primer render.
    const [formData, setFormData] = useState<EditFormData>(() => (
        user && open ? { correo: user.correo || '', rol: user.rol || '' } : { correo: '', rol: '' }
    ));

    // Efecto para cargar los datos del usuario cuando el modal se abre o el usuario cambia
    // Ajuste durante el render (sin efecto) cuando cambian `user` u `open`.
    const [origen, setOrigen] = useState({ user, open });
    if (origen.user !== user || origen.open !== open) {
        setOrigen({ user, open });
        if (user && open) {
            setFormData({
                correo: user.correo || '',
                rol: user.rol || '', // Sin nombre de rol (p. ej. usuarios TG) queda vacío: no se asigna ninguno.
            });
        } else if (!open) {
            // Limpiar el formulario si el modal se cierra
            setFormData({ correo: '', rol: '' });
        }
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        // Manejo de Input (correo)
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
    };

    const handleSelectChange = (value: string): void => {
        // Manejo de Select (rol)
        setFormData((prev) => ({
            ...prev,
            rol: value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        if (!user || bloqueo.soloLectura) return; // Seguridad (y formulario bloqueado por otro usuario)

        // Validación básica
        if (!formData.correo) {
            toast.error("Por favor, completa todos los campos requeridos.");
            return;
        }

        // Solo viaja lo que cambió respecto a lo mostrado; el rol propio nunca.
        const body = camposCambiados({ ...formData }, { correo: user.correo || '', rol: user.rol || '' });
        if (rolBloqueado) delete body.rol;
        if (!Object.keys(body).length) {
            toast.info("No hay cambios que guardar.");
            onClose();
            return;
        }

        try {
            // Llama a 'updateUser' con el ID y los datos
            await onSave(body);
            onClose(); // Cierra el modal solo si tiene éxito
            toast.success("Usuario actualizado correctamente.");
        } catch (error) {
            // El modal queda abierto y se muestra el motivo del servidor (403, 400…).
            toast.error(motivoDelError(error, "No se pudo actualizar el usuario."));
            console.error("Fallo al actualizar usuario:", error);
        }
    };

    return { bloqueo, rolBloqueado, formData, handleChange, handleSelectChange, handleSubmit };
}
