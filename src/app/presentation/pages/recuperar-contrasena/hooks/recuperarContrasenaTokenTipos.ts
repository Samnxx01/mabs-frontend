import { z } from 'zod';

/** Tipos, constantes y utilidades de RecuperarContrasenaToken, separados del componente y de su hook. */
export const schema = z.object({
    correo: z.string().email('Ingresa un correo electrónico válido'),
    password: z
        .string()
        .min(8, 'Mínimo 8 caracteres')
        .regex(/[A-Z]/, 'Debe contener al menos una mayúscula')
        .regex(/[0-9]/, 'Debe contener al menos un número'),
    confirmar: z.string(),
}).refine(d => d.password === d.confirmar, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmar'],
});


export type FormData = z.infer<typeof schema>;
