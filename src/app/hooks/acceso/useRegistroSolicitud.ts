import { useEffect, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { NavigateFunction } from 'react-router-dom';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { registerClient } from '@/app/services/clientService';
import { getRegistroCorreoDisponible } from '@/app/services/acceso/registroService';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import type { TurnstileGate } from '@/app/hooks/useTurnstile';
import { EMPTY_FIELDS_MESSAGE, type RegisterFormData, type RegisterError } from '@/app/types/acceso/registro';

type Parametros = {
  form: UseFormReturn<RegisterFormData>;
  captcha: Pick<TurnstileGate, 'ready' | 'token' | 'reset'>;
  rol: 'CLIENTE' | 'INVITADO';
  navigate: NavigateFunction;
};

/** Coordina disponibilidad y alta publica; ninguna respuesta obsoleta altera otro formulario o navega tras salir. */
export function useRegistroSolicitud({ form, captcha, rol, navigate }: Parametros) {
  const activo = useRef(false), operacion = useRef(false), registrado = useRef(false), lectura = useRef(0);
  // El ámbito es un objeto nuevo por rol; se renueva durante el render al comparar con el valor previo (sin escribir refs).
  const [ambito, setAmbito] = useState({ rol });
  let scope = ambito;
  const cambioAmbito = ambito.rol !== rol;
  if (cambioAmbito) { scope = { rol }; setAmbito(scope); }
  const contexto = useRef(scope);
  const captchaActual = useRef(captcha);
  // El ámbito vigente y el último captcha se guardan en un efecto declarado antes que el resto.
  useEffect(() => { contexto.current = scope; captchaActual.current = captcha; });
  const peticiones = useRef(new Map<string, Promise<{ disponible: boolean }>>());
  const redireccion = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [checkingEmail, setCheckingEmail] = useState(false);
  // `enCurso` espeja a `operacion` para el render; tras un alta confirmada el botón sigue bloqueado en ese ámbito.
  const [enCurso, setEnCurso] = useState(false), [registradoEn, setRegistradoEn] = useState<object | null>(null);
  const isSubmitting = enCurso || registradoEn === scope;
  const [dialogOpen, setDialogOpen] = useState(false), [dialogMessage, setDialogMessage] = useState('');
  // Al cambiar de rol se descartan los avisos del formulario anterior durante el render.
  if (cambioAmbito) { setCheckingEmail(false); setDialogOpen(false); setDialogMessage(''); }
  const actual = () => activo.current && contexto.current === scope;
  const correoActual = () => form.getValues('email').trim().toLowerCase();
  useEffect(() => {
    activo.current = true;
    const lecturaVigente = lectura, redirecciones = redireccion; // Alias del ref: el contador se incrementa al desmontar, no se lee un nodo.
    return () => { activo.current = false; ++lecturaVigente.current; clearTimeout(redirecciones.current); };
  }, []);
  useEffect(() => {
    ++lectura.current; registrado.current = false; clearTimeout(redireccion.current);
  }, [scope]);

  const invalidarCorreo = () => {
    if (!actual()) return;
    ++lectura.current; setCheckingEmail(false); form.clearErrors('email');
  };
  const comprobarCorreo = async (): Promise<boolean> => {
    if (!actual() || registrado.current) return false;
    const correo = correoActual(), secuencia = ++lectura.current;
    if (!z.string().email().safeParse(correo).success) { setCheckingEmail(false); return false; }
    const vigente = () => actual() && secuencia === lectura.current && correoActual() === correo;
    setCheckingEmail(true);
    try {
      // Blur y submit del mismo correo comparten solo la lectura en curso; nunca cachean disponibilidad completada.
      let pendiente = peticiones.current.get(correo);
      if (!pendiente) {
        pendiente = Promise.resolve().then(() => getRegistroCorreoDisponible(correo));
        peticiones.current.set(correo, pendiente);
        const peticion = pendiente;
        void pendiente.then(() => {
          if (peticiones.current.get(correo) === peticion) peticiones.current.delete(correo);
        }, () => {
          if (peticiones.current.get(correo) === peticion) peticiones.current.delete(correo);
        });
      }
      const data = await pendiente;
      if (!vigente()) return false;
      if (!data.disponible) {
        form.setError('email', { type: 'manual', message: 'Este correo ya está registrado. Inicia sesión o recupera tu contraseña.' });
        return false;
      }
      form.clearErrors('email'); return true;
    } catch {
      if (vigente()) form.setError('email', { type: 'manual', message: 'No se pudo validar el correo. Intenta nuevamente.' });
      return false;
    } finally { if (vigente()) setCheckingEmail(false); }
  };
  const onFormInvalid = (errors: { confirmPassword?: { message?: string } }): void => {
    if (!actual() || operacion.current || registrado.current) return;
    toast.error(errors.confirmPassword?.message || EMPTY_FIELDS_MESSAGE);
  };
  const onValidSubmit = async (data: RegisterFormData): Promise<void> => {
    if (!actual() || operacion.current || registrado.current) return;
    if (!captchaActual.current.ready) { toast.warning('Completa la verificación de seguridad.'); return; }
    // Ref sincrona: dos handlers disparados antes del siguiente render no pueden crear dos solicitudes.
    operacion.current = true; setEnCurso(true); setDialogOpen(false);
    const correo = data.email.trim().toLowerCase();
    let postIniciado = false;
    let tokenConsumido = '';
    try {
      if (correoActual() !== correo || !(await comprobarCorreo()) || !actual()) return;
      if (!captchaActual.current.ready) { toast.warning('Completa la verificación de seguridad.'); return; }
      postIniciado = true;
      tokenConsumido = captchaActual.current.token;
      const result = await registerClient({ email: correo, password: data.password, rol, turnstileToken: tokenConsumido });
      if (!actual()) return;
      registrado.current = true; setRegistradoEn(scope);
      ++lectura.current; setCheckingEmail(false);
      // La cuenta confirmada no se vuelve a crear aunque el transporte de correo haya fallado.
      if (result.correoVerificacionEnviado === false) toast.warning(result.msg || 'Tu cuenta fue creada. Contacta soporte para verificarla.');
      else toast.success('¡Registro exitoso! Revisa tu correo de verificación. Redirigiendo a Login...');
      redireccion.current = setTimeout(() => { if (actual()) navigate(getGovernedLoginPath()); }, 1000);
    } catch (error) {
      if (!actual()) return;
      // Un error tardio no descarta una verificacion nueva resuelta mientras esperaba el POST anterior.
      if (postIniciado && captchaActual.current.token === tokenConsumido) captchaActual.current.reset();
      const err = error as RegisterError;
      const status = err.status || err.response?.status;
      if (status === 409 || err.message?.toLowerCase().includes('correo en uso')) {
        if (correoActual() === correo) form.setError('email', { type: 'manual', message: 'Este correo ya está registrado.' });
        toast.error('Este correo ya está registrado. Intenta iniciar sesión.');
      } else {
        setDialogMessage(err.message || 'Error al registrar. Intenta más tarde.'); setDialogOpen(true);
      }
    } finally {
      operacion.current = false;
      if (activo.current) setEnCurso(false);
    }
  };
  return {
    checkingEmail, isSubmitting, dialogOpen, setDialogOpen, dialogMessage,
    comprobarCorreo, invalidarCorreo, onFormInvalid, onValidSubmit,
    handleCloseDialog: () => { setDialogOpen(false); setDialogMessage(''); },
  };
}
