/** Validacion vigente de solicitud de recuperacion: mismo texto y criterio. */
import { z } from 'zod';
export const schema = z.object({
    correo: z.string().email('Ingresa un correo electrónico válido'),
});

export type FormData = z.infer<typeof schema>;

