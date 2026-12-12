/**
 * Reglas puras sobre filas del catálogo de rutas: layout, tipo de acceso (público/privado/híbrido),
 * mezcla de catálogos, alias de componentes y coincidencia de paths. Sin HTTP ni estado.
 */
import { normalizeRoutePath, toRelativeRoutePath } from '../routePathNormalizer';
import type { RouteCatalogRow } from './rutasTipos';

export const normalizeLayout = (layout: string): string =>
    (layout || "").replace(/\//g, "").trim().toLowerCase();

export const isAdminLayout = (layout: string): boolean => {
    const nl = normalizeLayout(layout);
    return nl === "adminlayout" || nl === "privatelayout";
};

/** Quita extensión de archivo del nombre de componente en BD. */
export const stripRouteComponentExtension = (name: string): string =>
    String(name || '').replace(/\.(jsx|tsx|js|ts)$/i, '').replace(/\.+$/, '').trim();

/**
 * Alinea nombres de componente en BD con archivos `.tsx` del frontend.
 * Rutas de perfil de afiliado suelen venir como `UsuariosGobernanza*` sin archivo físico.
 */
export const normalizeAdminRouteComponent = (component: string, path = ''): string => {
    const comp = stripRouteComponentExtension(component);
    const pathNorm = String(path || '').toLowerCase();

    // Vista adicional de facturacion de membresias. No reemplaza el arbol de
    // vouchers existente: solo corrige parametrizaciones antiguas de esta ruta.
    if (/(?:^|\/)parametros-referidos\/facturacion(?:\/|$)/i.test(pathNorm)) {
        return 'VouchersRedMembresia';
    }

    // El generador de enlace bajo dashboard-de-referidos es el de REFERIDOS (generadorenlaceReferidos): componente
    // propio, independiente del de ventas, con el mismo diseño y su bloqueo por membresía inactiva. En BD suele
    // apuntar a GestionReferidos/MembershipDashboard, que no es el generador y consulta APIs fuera del marco afiliado.
    if (/(?:^|\/)dashboard-de-referidos\/generador-enlace(?:\/|$)/i.test(pathNorm)) {
        return 'generadorenlaceReferidos';
    }

    // Página autónoma del Tenant Global autenticado. Debe conservar su componente
    // de ruta y no caer en GobernanzaTenantRoutePage, cuyo flujo por defecto es SA.
    if (comp === 'TenantGlobalActualizarPropioForm') {
        return comp;
    }

    // Los formularios de gobernanza publicados en gobernanzaModuloConfigs son piezas internas:
    // requieren endpoint, menuState y callbacks que una ruta dinamica no puede suministrar.
    // La ruta monta un wrapper sin props y este resuelve tabs/formulario desde la API parametrizada.
    if (/^Tenant[A-Za-z0-9]+Form$/.test(comp) || comp === 'GobernanzaTenantFormByEndpoint') {
        return 'GobernanzaTenantRoutePage';
    }
    if (/^Perm[A-Za-z0-9]+Form$/.test(comp) || comp === 'GobernanzaPermisosFormByEndpoint') {
        return 'GobernanzaPermisosRoutePage';
    }
    if (/^Reglas[A-Za-z0-9]+(?:Form|Panel)$/.test(comp) || comp === 'GobernanzaReglasFormByEndpoint') {
        return 'GobernanzaReglasRoutePage';
    }
    if (comp === 'GobernanzaFormularioPorRuta') {
        if (pathNorm.includes('permiso')) return 'GobernanzaPermisosRoutePage';
        if (pathNorm.includes('regla')) return 'GobernanzaReglasRoutePage';
        return 'GobernanzaTenantRoutePage';
    }

    if (
        pathNorm.includes('perfil-cliente') ||
        pathNorm.includes('mi-perfil') ||
        /(?:^|\/)perfil(?:\/|$)/i.test(pathNorm)
    ) {
        return 'Perfil';
    }
    if (comp === 'ConfiguracionPerfil') return 'Perfil';
    if (/^UsuariosGobernanza/i.test(comp)) {
        return pathNorm.includes('perfil') ? 'Perfil' : 'GestionUsuarios';
    }
    return comp;
};

const KNOWN_ACCESS_TYPE_CODES = new Set(['PUBLIC', 'PRIVATE', 'AUTH', 'ADMIN']);

/** Resuelve PUBLIC/PRIVATE aunque publicIdMiddleware haya colapsado accessType a UUIDs. */
export const resolveRouteAccessTypeCodes = (route: RouteCatalogRow): string[] => {
    if (Array.isArray(route.accessTypeCodes) && route.accessTypeCodes.length > 0) {
        return route.accessTypeCodes
            .map((code) => String(code || '').trim().toUpperCase())
            .filter(Boolean);
    }

    const raw = Array.isArray(route.accessType)
        ? route.accessType
        : route.accessType
            ? [route.accessType]
            : [];

    const fromAccessType = raw
        .map((entry) => {
            if (typeof entry === 'string') {
                const code = entry.trim().toUpperCase();
                return KNOWN_ACCESS_TYPE_CODES.has(code) ? code : '';
            }
            return String((entry as { accessType?: string })?.accessType || '').trim().toUpperCase();
        })
        .filter(Boolean);

    if (fromAccessType.length > 0) {
        return [...new Set(fromAccessType)];
    }

    const fallback: string[] = [];
    if (route.renderTag === 'publico-view' || route.mostrarEnNavbarPublico === true) {
        fallback.push('PUBLIC');
    }
    if (route.renderTag === 'private-view' || route.mostrarEnSidebar === true) {
        fallback.push('PRIVATE');
    }
    return [...new Set(fallback)];
};

const routeHasPublicAccess = (route: RouteCatalogRow): boolean =>
    resolveRouteAccessTypeCodes(route).includes('PUBLIC');

export const routeHasPrivateAccess = (route: RouteCatalogRow): boolean =>
    resolveRouteAccessTypeCodes(route).some((code) =>
        code === 'PRIVATE' || code === 'AUTH' || code === 'ADMIN'
    );

export const isHybridSecurityRoute = (route: RouteCatalogRow): boolean =>
    route.estadoRuta === true && routeHasPublicAccess(route) && routeHasPrivateAccess(route);

export const isPublicCatalogRoute = (route: RouteCatalogRow): boolean => {
    if (!route.estadoRuta || isHybridSecurityRoute(route)) return false;
    if (!routeHasPublicAccess(route)) return false;
    if (normalizeLayout(route.layout) === 'publiclayout') return true;
    return route.mostrarEnNavbarPublico === true || route.renderTag === 'publico-view';
};

/** Híbrida expuesta en navbar/footer de tienda: conserva PublicLayout aunque haya sesión. */
export const isStorefrontHybridRoute = (route: RouteCatalogRow): boolean => {
    if (!isHybridSecurityRoute(route)) return false;
    const path = normalizeRoutePath(String(route.path || '')).toLowerCase();
    if (path.startsWith('/public/')) return true;
    return route.mostrarEnNavbarPublico === true || route.renderTag === 'publico-view';
};

const mergeRouteCatalogRow = (adminRow: RouteCatalogRow, publicRow: RouteCatalogRow): RouteCatalogRow => {
    const merged: RouteCatalogRow = { ...adminRow, ...publicRow };
    merged.mostrarEnSidebar = adminRow.mostrarEnSidebar === true || publicRow.mostrarEnSidebar === true;
    merged.mostrarEnNavbarPublico =
        adminRow.mostrarEnNavbarPublico === true || publicRow.mostrarEnNavbarPublico === true;
    merged.mostrarEnMenuUsuario =
        adminRow.mostrarEnMenuUsuario === true || publicRow.mostrarEnMenuUsuario === true;

    const accessCodes = [
        ...new Set([
            ...resolveRouteAccessTypeCodes(adminRow),
            ...resolveRouteAccessTypeCodes(publicRow),
        ]),
    ];
    if (accessCodes.length > 0) {
        merged.accessTypeCodes = accessCodes;
    }

    return merged;
};

export const mergeRouteCatalogRows = (
    adminRows: RouteCatalogRow[] = [],
    publicRows: RouteCatalogRow[] = [],
): RouteCatalogRow[] => {
    const byPath = new Map<string, RouteCatalogRow>();
    [...adminRows, ...publicRows].forEach((route) => {
        const key = normalizeRoutePath(String(route.path || ''));
        if (!key || key === '/') return;
        const prev = byPath.get(key);
        byPath.set(key, prev ? mergeRouteCatalogRow(prev, route) : route);
    });
    return Array.from(byPath.values());
};

/** Recibe únicamente las filas que ya superaron la autorización por herencia. */
export const resolvePrivateStandaloneRoutes = (authorizedRows: RouteCatalogRow[]) => authorizedRows
    .filter(r => r.estadoRuta && !/^\/admin(?:\/|$)/i.test(String(r.path || '')) && routeHasPrivateAccess(r) && !isHybridSecurityRoute(r))
    .map(r => ({ path: toRelativeRoutePath(r.path), component: normalizeAdminRouteComponent(r.component, r.path) }));

/** Variantes de path (tal cual, sin `/admin` y con `/admin`) con las que una fila puede coincidir. */
export const pathCandidatesForSecurityRouteRow = (r: RouteCatalogRow): string[] => {
    const rel = toRelativeRoutePath(String(r.path || '').replace(/^\/admin\/?/i, ''));
    return [
        normalizeRoutePath(String(r.path || '')),
        normalizeRoutePath(`/${rel}`),
        normalizeRoutePath(`/admin/${rel}`),
    ];
};

/** `true` si alguna variante del path de la fila es el path normalizado actual. */
export const securityRouteRowMatchesNormalizedPath = (r: RouteCatalogRow, currentNorm: string): boolean =>
    pathCandidatesForSecurityRouteRow(r).some((p) => p === currentNorm);

/** `true` si el id o algún path de la fila está en el conjunto permitido. */
export const securityRouteRowAllowedByLookup = (
    r: RouteCatalogRow,
    lookup: { ids: Set<string>; paths: Set<string> },
): boolean => {
    const routeId = String(r._id || r.iud || '').trim();
    if (routeId && lookup.ids.has(routeId)) return true;
    return pathCandidatesForSecurityRouteRow(r).some((p) => lookup.paths.has(p));
};
