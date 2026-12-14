import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { leerUsuarioGuardado, prepararCambioProvisional } from '@/app/services/sesion/activacionCuenta';
import { getAuthToken } from '@/app/services/sesionService';
import { patchApi, patchTercerosCuentaClienteActivarPassword } from '@/app/services/acceso/cambiarContrasenaProvisionalService';

const schema = z.object({
    password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
    confirmarPassword: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
}).refine(datos => datos.password === datos.confirmarPassword, { message: 'Las contraseñas no coinciden', path: ['confirmarPassword'] });
type DatosCambio = z.infer<typeof schema>;

export function useCambiarContrasenaProvisional() {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const form = useForm<DatosCambio>({ resolver: zodResolver(schema), defaultValues: { password: '', confirmarPassword: '' } });
    const terminar = async (response: any) => {
        const usuario = response?.usuario || response?.data?.usuario || response;
        if (usuario?.verificado === false) {
            toast.info('Verifica tu correo antes de volver a ingresar.');
            await logout();
            navigate('/login', { replace: true });
        } else navigate('/perfil', { replace: true });
    };
    const onValidSubmit = async (datos: DatosCambio) => {
        setIsSubmitting(true);
        try {
            const token = getAuthToken();
            if (!token) throw new Error('No se encontró el token de autenticación');
            const { esProvisionalReferido, endpoint, body } = prepararCambioProvisional(leerUsuarioGuardado(), token, datos.password);
            const response = await patchApi(endpoint, body);
            if (response) {
                toast.success('Contraseña actualizada exitosamente');
                if (!esProvisionalReferido) {
                    const creadas = Number(response?.comisiones?.created || 0);
                    if (creadas > 0) toast.info(`Comisiones Pipeline B procesadas (${creadas} registro(s)).`);
                    else if (response?.comisiones?.processed > 0) toast.warning(response?.comisiones?.detalle?.[0]?.msg
                        || 'La venta quedó registrada pero sus comisiones requieren revisión en el dashboard.');
                }
                await terminar(response);
            }
        } catch (error) { toast.error(error instanceof Error ? error.message : 'Error al actualizar la contraseña'); }
        finally { setIsSubmitting(false); }
    };
    const onMantenerPassword = async () => {
        setIsSubmitting(true);
        try {
            const response = await patchTercerosCuentaClienteActivarPassword();
            if (response) {
                toast.success('Cuenta activada. Conservaste tu contraseña actual.');
                const creadas = Number(response?.comisiones?.created || 0);
                if (creadas > 0) toast.info(`Comisiones Pipeline B procesadas (${creadas} registro(s)).`);
                await terminar(response);
            }
        } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudo activar la cuenta'); }
        finally { setIsSubmitting(false); }
    };
    return { form, isSubmitting, onValidSubmit, onMantenerPassword,
        onFormInvalid: () => toast.warning('Por favor, completa todos los campos correctamente') };
}
