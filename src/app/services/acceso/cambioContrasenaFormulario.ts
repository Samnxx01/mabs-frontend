/**
 * Validación del cambio de contraseña provisional y aviso sobre las comisiones que dispara la activación.
 */
import { z } from 'zod';

/** Mínimo de 6 caracteres y confirmación igual a la contraseña. */
export const cambioContrasenaSchema = z.object({
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  confirmarPassword: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
}).refine((data) => data.password === data.confirmarPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmarPassword'],
});

/** Valores del formulario. */
export interface CambioContrasenaFormData {
  password: string;
  confirmarPassword: string;
}

/** Resumen de comisiones que devuelve la activación de la cuenta. */
export interface ResumenComisiones {
  created?: number | string;
  processed?: number;
  detalle?: { msg?: string }[];
}

/** Aviso a mostrar tras activar la cuenta. */
export interface AvisoComisiones {
  tipo: 'info' | 'warning';
  mensaje: string;
}

/**
 * Decide el aviso de comisiones Pipeline B.
 * @param comisiones Resumen devuelto por el servidor.
 * @returns Informativo si se crearon registros, advertencia si se procesó sin crear ninguno, o `null`.
 */
export const avisoComisionesPipelineB = (comisiones?: ResumenComisiones | null): AvisoComisiones | null => {
  const creadas = Number(comisiones?.created || 0);
  if (creadas > 0) {
    return { tipo: 'info', mensaje: `Comisiones Pipeline B procesadas (${creadas} registro(s)).` };
  }
  if ((comisiones?.processed ?? 0) > 0) {
    return {
      tipo: 'warning',
      mensaje: comisiones?.detalle?.[0]?.msg
        || 'La venta quedó registrada pero las comisiones Pipeline B no se materializaron. Usa Reencolar en el dashboard.',
    };
  }
  return null;
};
