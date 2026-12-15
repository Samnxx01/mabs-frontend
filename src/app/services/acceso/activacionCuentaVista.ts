/** Seleccion de retorno tras activar cuenta: conserva las restricciones de ruta vigentes. */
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

