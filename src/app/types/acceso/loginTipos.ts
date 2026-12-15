import { z } from 'zod';

/** Tipos, constantes y utilidades de Login, separados del componente y de su hook. */
export interface LoginFormData {
    correo: string;
    password: string;
}


export interface LoginResponse {
    msg?: string;
    token?: string;
    usuario?: {
        rol: string;
        [key: string]: any;
    };
    requiereActualizacion?: boolean;
}


export interface LoginError {
    status?: string | number;
    message?: string;
}

// --- Constantes y Esquemas ---

export const EMPTY_FIELDS_MESSAGE = 'Por favor, completa todos los campos requeridos para acceder.';

export const CREDENTIAL_ERROR_MESSAGE = 'Credenciales inválidas. Verifica tu correo y contraseña.';

export const CRITICAL_ERROR_TITLE = 'Error de Conexión';


export const loginSchema = z.object({
    correo: z.string().trim().toLowerCase().email('Correo electrónico inválido').min(1, 'Este campo es obligatorio'),
    password: z.string().min(1, 'La contraseña es obligatoria'),
});
