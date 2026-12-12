/**
 * Estado y envío del formulario de edición de usuario.
 */
import React, { useState } from 'react';
import { toast } from 'react-toastify';
import type { UserEditModalProps } from '@/types/components';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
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
    // El modal puede montarse ya abierto y con el usuario definido: el estado inicial debe salir de ellos,
    // porque el ajuste durante el render solo corre cuando `user` u `open` cambian después del primer render.
    const [formData, setFormData] = useState<EditFormData>(() => (
        user && open ? { correo: user.correo || '', rol: user.rol || 'CLIENTE' } : { correo: '', rol: '' }
    ));

    // Efecto para cargar los datos del usuario cuando el modal se abre o el usuario cambia
    // Ajuste durante el render (sin efecto) cuando cambian `user` u `open`.
    const [origen, setOrigen] = useState({ user, open });
    if (origen.user !== user || origen.open !== open) {
        setOrigen({ user, open });
        if (user && open) {
            setFormData({
                correo: user.correo || '',
                rol: user.rol || 'CLIENTE', // Asegúrate de tener un valor por defecto
            });
        } else if (!open) {
            // Limpiar el formulario si el modal se cierra
            setFormData({ correo: '', rol: 'CLIENTE' });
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
        if (!formData.correo || !formData.rol) {
            toast.error("Por favor, completa todos los campos requeridos.");
            return;
        }

        try {
            // Llama a 'updateUser' con el ID y los datos
            await onSave(formData);
            onClose(); // Cierra el modal solo si tiene éxito
            toast.success("Usuario actualizado correctamente.");
        } catch (error) {
            // El error es manejado externamente por el hook y mostrado con updateError,
            // pero si hay un error de red/código, lo mostramos aquí.
            console.error("Fallo al actualizar usuario:", error);
        }
    };

    return { bloqueo, formData, handleChange, handleSelectChange, handleSubmit };
}
