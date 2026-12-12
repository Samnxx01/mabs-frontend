/**
 * Textos y destino de la página de activación de cuenta a partir de los parámetros del enlace.
 */

/** Destino solicitado en la URL; solo se aceptan rutas internas. */
export const resolveRedirectPath = (params: URLSearchParams): string => {
    const requestedPath = String(
        params.get('redirect') || params.get('returnTo') || ''
    ).trim();

    return requestedPath.startsWith('/')
        && !requestedPath.startsWith('//')
        && !requestedPath.includes('\\')
        ? requestedPath
        : '';
};

/** Título de la activación correcta, con la razón social y el nombre cuando se conocen. */
export const tituloBienvenidaActivacion = (razonSocial: string | undefined, nombre: string): string =>
    razonSocial
        ? nombre
            ? `¡Bienvenido a ${razonSocial}, ${nombre}!`
            : `¡Bienvenido a ${razonSocial}!`
        : nombre
            ? `¡Bienvenido, ${nombre}!`
            : '¡Tu cuenta ha sido activada!';

/** Mensaje de la activación fallida. `error`: 'token-invalido' | 'ya-verificado' | 'servidor'. */
export const describirErrorActivacion = (error: string) => {
    const esYaVerificado = error === 'ya-verificado';
    const esServidor = error === 'servidor';
    const titulo = esYaVerificado
        ? 'Cuenta ya verificada'
        : esServidor
          ? 'No pudimos completar la verificación'
          : 'Enlace inválido o expirado';
    const descripcion = esYaVerificado
        ? 'Esta cuenta ya fue activada anteriormente. Puedes iniciar sesión directamente.'
        : esServidor
          ? 'Ocurrió un error en el servidor al verificar tu correo. Intenta de nuevo en unos minutos o contacta a soporte.'
          : 'El enlace de activación no es válido o ha expirado. Contacta a soporte para recibir uno nuevo.';

    return { esYaVerificado, titulo, descripcion };
};
