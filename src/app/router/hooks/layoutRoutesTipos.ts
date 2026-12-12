

/** Tipos, constantes y utilidades de LayoutRoutes, separados del componente y de su hook. */
// —— Dynamic component map via Vite glob —————————————————————
// Escanea TODOS los .tsx de pages/ y components/admin/ automáticamente.
// Al agregar un nuevo componente, se registra solo con el nombre del archivo.
export type ComponentMapType = Record<string, React.LazyExoticComponent<React.ComponentType<object>>>;


export interface RouteConfig {
    path: string;
    /** Path completo de la ruta en base de datos (las rutas admin llevan `path` relativo). */
    pathGuardado?: string;
    component: string;
    children?: RouteConfig[];
}


export interface AuthorizedRoutes {
    publicRoutes?: RouteConfig[];
    adminRoutes?: RouteConfig[];
    authRoutes?: RouteConfig[];
    hybridStorefrontRoutes?: RouteConfig[];
    hybridAdminShellRoutes?: RouteConfig[];
    /** Vistas privadas autorizadas fuera de `/admin`; se registran con su path completo bajo AdminLayout. */
    privateStandaloneRoutes?: RouteConfig[];
    warnings?: Array<{ code: string; message: string }>;
    loadFailed?: boolean;
}


// ── Hybrid layout ──────────────────────────────────────────────────────────────
// Rutas híbridas de panel (/admin/* sin flag de tienda): AdminLayout con sesión.
export const flattenRouteConfigs = (routes: RouteConfig[] = []): Array<{ path: string; component: string }> => {
    const flat: Array<{ path: string; component: string }> = [];
    const walk = (items: RouteConfig[] = [], parentPath = ''): void => {
        items.forEach((route) => {
            const rawPath = String(route.path || '').trim();
            // Igual que renderRoutes: el catálogo suele entregar los hijos con la ruta completa (ya incluye al
            // padre). Concatenar de nuevo duplicaba el prefijo (/admin/parametros/parametros/...) y la ruta real
            // nunca figuraba como autorizada.
            const relativo = (valor: string): string => valor.replace(/^\/admin\/?/i, '').replace(/^\/+|\/+$/g, '');
            const padreRel = relativo(parentPath);
            const hijoRel = relativo(rawPath);
            const yaIncluyePadre = Boolean(padreRel) && (hijoRel === padreRel || hijoRel.startsWith(`${padreRel}/`));
            const fullPath = parentPath && !yaIncluyePadre
                ? `${parentPath.replace(/\/$/, '')}/${rawPath.replace(/^\//, '')}`
                : rawPath;
            if (fullPath) {
                flat.push({
                    path: fullPath.startsWith('/admin/')
                        ? fullPath
                        : `/admin/${fullPath.replace(/^\/admin\/?/i, '').replace(/^\//, '')}`,
                    component: String(route.component || ''),
                });
            }
            if (Array.isArray(route.children) && route.children.length > 0) {
                walk(route.children, fullPath);
            }
        });
    };
    walk(routes);
    return flat;
};


/** Normaliza una ruta para comparar: sin barras finales, decodificada y en minúsculas (React Router no distingue mayúsculas). */
export const normalizarRutaComparable = (ruta: string): string => {
    let valor = String(ruta || '').trim();
    try { valor = decodeURIComponent(valor); } catch { /* se compara tal cual */ }
    return (valor.replace(/\/+$/, '') || '/').toLowerCase();
};


/** true si `actual` coincide con alguna ruta autorizada; los segmentos `:param` aceptan cualquier valor. */
export const rutaCoincideConAutorizadas = (actual: string, autorizadas: Iterable<string>): boolean => {
    const segmentosActual = normalizarRutaComparable(actual).split('/');
    for (const candidata of autorizadas) {
        const segmentos = normalizarRutaComparable(candidata).split('/');
        if (segmentos.length !== segmentosActual.length) continue;
        if (segmentos.every((seg, i) => seg.startsWith(':') || seg === segmentosActual[i])) return true;
    }
    return false;
};


export interface RouteLoadError {
    status?: number | null;
    message: string;
}


export const MAX_REINTENTOS_CARGA_FALLIDA = 6;

export const REINTENTO_CARGA_FALLIDA_MS = 5_000;
