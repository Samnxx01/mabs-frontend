import { z } from 'zod';
import type { ApiResponse } from '@/types/common';

/** El alta ya esta confirmada aunque el proveedor de correo pueda fallar despues del commit. */
export interface RegistroClienteResponse extends ApiResponse {
    msg?: string;
    correoVerificacionEnviado?: boolean;
}

/** Tipos, constantes y utilidades de Registro, separados del componente y de su hook. */
export interface RegisterFormData {
    email: string;
    password: string;
    confirmPassword: string;
}


export interface ClientData {
    email: string;
    password: string;
    rol: string;
}


export interface RegisterError {
    status?: number;
    response?: {
        status?: number;
    };
    message?: string;
}

// --- Constantes y Esquemas ---

export const EMPTY_FIELDS_MESSAGE = 'Por favor, completa todos los campos requeridos.';

export const CRITICAL_ERROR_TITLE = 'Error del Servidor';

// Schema Extendido: Incluye confirmPassword y validación de coincidencia

export const registerSchema = z.object({
    email: z.string().trim().toLowerCase().email('Debe ser un correo electrónico válido').min(1, 'El correo es obligatorio'),
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
})
    .refine((data) => data.password === data.confirmPassword, {
        message: 'Las contraseñas no coinciden.',
        path: ['confirmPassword'],
    });
