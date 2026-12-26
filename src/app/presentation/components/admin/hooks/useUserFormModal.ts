/**
 * Estado y envío del formulario de alta de usuario.
 */
import React, { useState } from 'react';
import { toast } from 'react-toastify';
import type { UserFormModalProps } from '@/types/components';
import { motivoDelError } from '@/app/services/acceso/cuentaPropia';

interface FormData {
    correo: string;
    password: string;
    rol: string;
}

export function useUserFormModal({
    open,
    onClose,
    onSubmit,
}: Pick<UserFormModalProps, 'open' | 'onClose' | 'onSubmit'>) {
    const [formData, setFormData] = useState<FormData>({
        correo: '',
        password: '',
        rol: 'ADMIN',
    });

    // Limpiar el formulario si cerramos el modal
    // Ajuste durante el render: al pasar a cerrado se reinicia el formulario (sin efecto).
    const [abiertoPrevio, setAbiertoPrevio] = useState(open);
    if (abiertoPrevio !== open) {
        setAbiertoPrevio(open);
        if (!open) setFormData({ correo: '', password: '', rol: 'ADMIN' });
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        // Manejo de Input (correo, password)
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
        // Validación básica manual antes de la llamada al hook
        if (!formData.correo || !formData.password || !formData.rol) {
            alert("Por favor, completa todos los campos."); // Usamos alert temporalmente
            return;
        }

        try {
            await onSubmit(formData); // Llama a 'createUser'
            onClose(); // Cierra el modal solo si tiene éxito
        } catch (error) {
            // El modal queda abierto y se muestra el motivo del servidor (403, 400…).
            toast.error(motivoDelError(error, "No se pudo crear el usuario."));
            console.error("Fallo al crear usuario:", error);
        }
    };

    return { formData, handleChange, handleSelectChange, handleSubmit };
}
