import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { getRecuperacionSeguridadPasswordValidar, postRecuperacionSeguridadCambioPasswordTodos } from '@/app/services/acceso/recuperarContrasenaTokenService';
import { schema, FormData } from './recuperarContrasenaTokenTipos';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';

/**
 * Estado, efectos y acciones de RecuperarContrasenaToken. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useRecuperarContrasenaToken() {
  const navigate = useNavigate();

  const { token } = useParams();

  const [params] = useSearchParams();


  // El backend envía el enlace con el token en un query param, p.ej. ?token=84bca...
  // Si el backend usa otro nombre de param, se ajusta aquí.
  const tokenUrl = token ?? params.get('token') ?? params.get('fantasma') ?? '';


  const [exito, setExito] = useState(false);

  const [loading, setLoading] = useState(false);

  const [validandoToken, setValidandoToken] = useState(true);

  const [tokenValido, setTokenValido] = useState(false);

  const [errorApi, setErrorApi] = useState<string | null>(null);

  const [verPass, setVerPass] = useState(false);

  const [verConf, setVerConf] = useState(false);

  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  const [correoRegistrado, setCorreoRegistrado] = useState('');

  const submitEnCursoRef = useRef(false);


  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { correo: '', password: '', confirmar: '' },
  });


  // setValue de react-hook-form es estable entre renders.
  const { setValue } = form;

  // Sin token no hay nada que validar; con token nuevo se vuelve a marcar la validación.
  useAjustarAlCambiar([tokenUrl], () => {
    if (!tokenUrl) {
      setValidandoToken(false);
      setTokenValido(false);
    } else {
      setValidandoToken(true);
      setErrorApi(null);
    }
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!tokenUrl) return;

    let cancelado = false;
    const validar = async () => {
      try {
        const data = await getRecuperacionSeguridadPasswordValidar(tokenUrl) ?? {};
        const payload = data?.data ?? data?.usuario ?? data?.user ?? data;
        if (!cancelado) {
          const correoRegistrado = String(
            payload?.correo || payload?.email || data?.correo || data?.email || '',
          ).trim().toLowerCase();
          if (!correoRegistrado) throw new Error('El enlace no tiene un usuario asociado.');
          setValue('correo', correoRegistrado, { shouldValidate: true });
          setCorreoRegistrado(correoRegistrado);
          setTokenValido(true);
        }
      } catch (err: unknown) {
        if (!cancelado) {
          setTokenValido(false);
          setErrorApi(String((err as Error)?.message || 'Enlace inválido o expirado.'));
        }
      } finally {
        if (!cancelado) setValidandoToken(false);
      }
    };

    void validar();
    return () => {
      cancelado = true;
    };
  }, [tokenUrl, setValue]);


  // Si el admin cambia el logo se vuelve a pedir; el enlace validado y lo escrito no se tocan.
  const versionLogo = useVersionContenidoPublico('logos-corporativos');

  useEffect(() => {
    void fetchSplashLogo(false, { forceRefresh: true })
      .then((res) => setLogoUrl(resolveSplashLogoUrl(res?.logo)))
      .catch(() => setLogoUrl(null));
  }, [versionLogo]);


  const onSubmit = async ({ password }: FormData) => {
    if (submitEnCursoRef.current) return;
    submitEnCursoRef.current = true;
    setLoading(true);
    setErrorApi(null);
    try {
      // El backend espera el token de recuperación en el header "fantasma".
      await postRecuperacionSeguridadCambioPasswordTodos(tokenUrl, correoRegistrado, password);
      setExito(true);
    } catch (err: unknown) {
      setErrorApi((err as { message?: string }).message || 'No pudimos cambiar tu contraseña. El enlace puede haber expirado.');
    } finally {
      submitEnCursoRef.current = false;
      setLoading(false);
    }
  };

  return {
    navigate,
    tokenUrl,
    form,
    onSubmit,
    exito,
    loading,
    validandoToken,
    tokenValido,
    errorApi,
    verPass,
    setVerPass,
    verConf,
    setVerConf,
    logoUrl,
    correoRegistrado,
  };
}
