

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


/** Quita `/admin`, y las barras de los extremos, para comparar rutas de panel entre sí. */
const rutaAdminRelativa = (valor: string): string =>
    String(valor || '').trim().replace(/^\/admin\/?/i, '').replace(/^\/+|\/+$/g, '');

/**
 * true si `hijo` es una ruta con su PATH PROPIO (absoluto dentro de /admin) que solo cuelga del
 * `padre` en el menú, y no una ruta relativa a él.
 *
 * El árbol del menú se agrupa por suite → módulo → formulario → subformulario, pero la URL de cada
 * vista es su `path` guardado. Una vista puede mostrarse bajo un padre con otro prefijo
 * (p. ej. «Notas débito y crédito» bajo «Consultar factura electrónica»). Se considera propia cuando
 * no empieza por el path del padre y comparte con él el primer tramo (el módulo raíz, `inventory`),
 * lo que indica que ya viene completa. Un hijo realmente relativo (`configuracion`) no cumple esto.
 *
 * Si el catálogo entrega `pathGuardado` absoluto (`/admin/...`), ese dato decide: la vista tiene path propio.
 * Sin él se usa el primer tramo compartido como respaldo.
 *
 * @param padre Ruta completa del padre.
 * @param hijo Path del hijo tal como llega del catálogo.
 * @param pathGuardadoHijo Path completo guardado en BD del hijo, si se conoce.
 */
export const esRutaPropiaFueraDelPadre = (padre: string, hijo: string, pathGuardadoHijo?: string): boolean => {
    const padreRel = rutaAdminRelativa(padre);
    const hijoRel = rutaAdminRelativa(hijo);
    if (!padreRel || !hijoRel) return false;
    if (hijoRel === padreRel || hijoRel.startsWith(`${padreRel}/`)) return false;
    if (/^\/admin\//i.test(String(pathGuardadoHijo || '').trim())) return true;
    const segmentosHijo = hijoRel.split('/');
    return segmentosHijo.length > 1 && segmentosHijo[0] === padreRel.split('/')[0];
};

/**
 * Separa del árbol las rutas con path propio que cuelgan de un padre con otro prefijo (ver
 * {@link esRutaPropiaFueraDelPadre}). React Router solo anida rutas cuyo path empieza por el del
 * padre; las separadas se registran al mismo nivel que las raíces con su path completo.
 * Conserva los hijos de cada ruta separada y no modifica el árbol recibido.
 *
 * @param routes Árbol de rutas del panel.
 * @returns `arbol` sin las rutas desplazadas y `separadas` con ellas (aplanadas, con sus propios hijos).
 */
export const separarRutasFueraDelPadre = (
    routes: RouteConfig[] = [],
): { arbol: RouteConfig[]; separadas: RouteConfig[] } => {
    const separadas: RouteConfig[] = [];
    const resolverRutaCompleta = (padre: string, hijo: string, pathGuardado?: string): string => {
        const padreRel = rutaAdminRelativa(padre);
        const hijoRel = rutaAdminRelativa(hijo);
        return padreRel && !(hijoRel === padreRel || hijoRel.startsWith(`${padreRel}/`))
            && !esRutaPropiaFueraDelPadre(padre, hijo, pathGuardado)
            ? `${padreRel}/${hijoRel}`
            : hijoRel;
    };
    const procesar = (items: RouteConfig[], padreCompleto: string): RouteConfig[] =>
        items.map((route) => {
            const completa = resolverRutaCompleta(padreCompleto, route.path, route.pathGuardado);
            if (!Array.isArray(route.children) || route.children.length === 0) return route;
            const hijosPropios: RouteConfig[] = [];
            route.children.forEach((hijo) => {
                if (esRutaPropiaFueraDelPadre(completa, hijo.path, hijo.pathGuardado)) {
                    // Se registra con su path propio; sus hijos se evalúan contra ese path.
                    const [procesado] = procesar([hijo], '');
                    separadas.push(procesado);
                } else {
                    hijosPropios.push(hijo);
                }
            });
            return { ...route, children: procesar(hijosPropios, completa) };
        });
    return { arbol: procesar(routes, ''), separadas };
};

// ── Hybrid layout ──────────────────────────────────────────────────────────────
// Rutas híbridas de panel (/admin/* sin flag de tienda): AdminLayout con sesión.
export const flattenRouteConfigs = (routes: RouteConfig[] = []): Array<{ path: string; component: string }> => {
    const flat: Array<{ path: string; component: string }> = [];
    const walk = (items: RouteConfig[] = [], parentPath = ''): void => {
        items.forEach((route) => {
            const rawPath = String(route.path || '').trim();
            // Con path propio (ver esRutaPropiaFueraDelPadre) no se antepone el prefijo del padre.
            const propia = esRutaPropiaFueraDelPadre(parentPath, rawPath, route.pathGuardado);
            // Igual que renderRoutes: el catálogo suele entregar los hijos con la ruta completa (ya incluye al
            // padre). Concatenar de nuevo duplicaba el prefijo (/admin/parametros/parametros/...) y la ruta real
            // nunca figuraba como autorizada.
            const relativo = (valor: string): string => valor.replace(/^\/admin\/?/i, '').replace(/^\/+|\/+$/g, '');
            const padreRel = relativo(parentPath);
            const hijoRel = relativo(rawPath);
            const yaIncluyePadre = Boolean(padreRel) && (hijoRel === padreRel || hijoRel.startsWith(`${padreRel}/`));
            const fullPath = parentPath && !yaIncluyePadre && !propia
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
