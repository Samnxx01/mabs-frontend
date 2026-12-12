import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'react-toastify';
import { leerUsuarioGuardado, prepararCambioProvisional } from '@/app/services/sesion/activacionCuenta';
import { getAuthToken } from '@/app/services/sesionService';
import { patchApi, patchTercerosCuentaClienteActivarPassword } from '@/app/services/acceso/cambiarContrasenaProvisionalService';
import {
  cambioContrasenaSchema,
  avisoComisionesPipelineB,
  type CambioContrasenaFormData,
} from '@/app/services/acceso/cambioContrasenaFormulario';

/**
 * Formulario de cambio de la contraseña provisional y la opción de conservarla; ambas activan la cuenta.
 * @returns Formulario validado, bandera de envío y manejadores.
 */
export function useCambiarContrasenaProvisional() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const form = useForm<CambioContrasenaFormData>({
    resolver: zodResolver(cambioContrasenaSchema),
    defaultValues: {
      password: '',
      confirmarPassword: '',
    }
  });

  const onValidSubmit = async (data: CambioContrasenaFormData): Promise<void> => {
    setIsSubmitting(true);

    try {
      const token = getAuthToken();
      if (!token) {
        throw new Error('No se encontró el token de autenticación');
      }

      const { esProvisionalReferido, endpoint, body } = prepararCambioProvisional(leerUsuarioGuardado(), token, data.password);

      const response = await patchApi(endpoint, body);

      if (response) {
        toast.success('Contraseña actualizada exitosamente');

        if (!esProvisionalReferido) {
          const aviso = avisoComisionesPipelineB(response?.comisiones);
          if (aviso) toast[aviso.tipo](aviso.mensaje);
        }

        setTimeout(() => {
          navigate('/perfil');
        }, 1000);
      }
    } catch (error) {
      console.error('Error al cambiar contraseña:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error al actualizar la contraseña';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Activa la cuenta conservando la contraseña actual: mismo flujo (provisional=false, Pipeline A y comisiones). */
  const onMantenerPassword = async (): Promise<void> => {
    setIsSubmitting(true);
    try {
      const response = await patchTercerosCuentaClienteActivarPassword();
      if (response) {
        toast.success('Cuenta activada. Conservaste tu contraseña actual.');
        const creadas = Number(response?.comisiones?.created || 0);
        if (creadas > 0) toast.info(`Comisiones Pipeline B procesadas (${creadas} registro(s)).`);
        setTimeout(() => navigate('/perfil'), 1000);
      }
    } catch (error) {
      console.error('Error al activar la cuenta sin cambiar contraseña:', error);
      toast.error(error instanceof Error ? error.message : 'No se pudo activar la cuenta');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onFormInvalid = (): void => {
    toast.warning('Por favor, completa todos los campos correctamente');
  };

  return { form, isSubmitting, onValidSubmit, onFormInvalid, onMantenerPassword };
}
