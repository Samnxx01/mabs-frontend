/**
 * Contratos del dominio de rutas: respuestas de la API de seguridad y modelos que consumen el router,
 * los menús y las pantallas. Solo tipos; no contiene lógica.
 */

export interface RouteResponse {
    success: boolean;
    message: string;
    total: number;
    data: Array<{
        _id: string;
        iud?: string;
        name: string;
        path: string;
        component: string;
        layout: string;
        icon: string | null;
        tipoNodo?: string | null;
        tipoNodoId?: {
            _id?: string;
            codigo?: string;
            nombre?: string;
            descripcion?: string;
            order?: number;
        } | null;
        padreId?: string | { _id?: string; iud?: string } | null;
        allowedRoles: Array<{ _id?: string; iud?: string }>;
        estadoRuta: boolean;
        mostrarEnSidebar?: boolean;
        mostrarEnNavbarPublico?: boolean;
        mostrarEnMenuUsuario?: boolean;
        tiquetaNavb?: string | null;
        menuUsuarioLabel?: string | null;
        menuUsuarioOrder?: number;
        renderTag?: string | null;
        formulariosConfig?: {
            habilitado?: boolean;
            modoAsignacion?: 'TENANT' | 'USUARIO' | 'NINGUNO';
            soloDios?: boolean;
        } | null;
        accessType: { _id: string; accessType: string; layout?: string } | Array<{ _id: string; accessType: string; layout?: string }> | string[];
        accessTypeCodes?: string[];
        order: number;
    }>;
}

export interface RouteTreeResponse {
    success: boolean;
    message: string;
    total?: number;
    actorTipo?: string;
    sourceCollection?: string | null;
    data: Array<{
        _id?: string;
        iud?: string;
        name: string;
        path: string;
        component: string;
        layout: string;
        icon?: string | null;
        estadoRuta?: boolean;
        order?: number;
        tipoNodo?: string | null;
        children?: unknown[];
    }>;
}

export interface HerenciaVista {
    _id?: string;
    id?: string;
    iud?: string;
    path?: string;
    layout?: string;
    estadoRuta?: boolean;
}

export interface HerenciaListadoContexto {
    tenantSuperTenantsPermitidos?: string[];
    tenantSuperTenantJwt?: string | null;
    tenantSuperTenantUsuario?: string | null;
    tenantSuperTenant?: string | null;
}

export interface HerenciaUsuarioResponse {
    ok?: boolean;
    contexto?: HerenciaListadoContexto;
    herencias?: Array<{
        vistas?: HerenciaVista[];
        tenantSuperTenant?: unknown;
    }>;
}

export interface AdminRouteConfig {
    path: string;
    /** Path completo de la ruta en base de datos; `path` va relativo y sin `/admin` para React Router. */
    pathGuardado?: string;
    component: string;
    children?: AdminRouteConfig[];
}

export interface AuthorizedRoutes {
    /** Vistas privadas autorizadas cuyo path no pertenece al prefijo /admin. */
    privateStandaloneRoutes?: Array<{ path: string; component: string }>;
    publicRoutes?: Array<{ path: string; component: string }>;
    adminRoutes?: AdminRouteConfig[];
    authRoutes?: Array<{ path: string; component: string }>;
    /** Híbridas de tienda: siempre PublicLayout (navbar horizontal). */
    hybridStorefrontRoutes?: Array<{ path: string; component: string }>;
    /** Híbridas de panel: AdminLayout con sesión, PublicLayout sin sesión. */
    hybridAdminShellRoutes?: Array<{ path: string; component: string }>;
    warnings?: Array<{ code: string; message: string }>;
    /** true cuando la carga falló (API caída, catálogo vacío transitorio): la lista vacía NO significa "sin acceso". */
    loadFailed?: boolean;
}

/** Vistas que las herencias del usuario permiten en el panel admin (ids y paths normalizados). */
export type HerenciaAdminPermitida = {
    idsPermitidos: Set<string>;
    pathsPermitidos: Set<string>;
    tieneAsignacion: boolean;
};

export interface RouteCatalogItem {
    iud: string;
    path: string;
    layout: string;
    component: string;
    name: string;
    icon?: string | null;
    tipoNodo?: string | null;
    tipoNodoId?: {
        _id?: string;
        codigo?: string;
        nombre?: string;
        descripcion?: string;
        order?: number;
    } | null;
    /** Objetos poblados o, si el backend colapsa la referencia, solo identificadores. */
    accessType?: Array<{ _id: string; accessType: string; layout?: string }> | string[];
    mostrarEnNavbarPublico?: boolean;
    mostrarEnSidebar?: boolean;
    mostrarEnMenuUsuario?: boolean;
    tiquetaNavb?: string | null;
    menuUsuarioLabel?: string | null;
    menuUsuarioOrder?: number;
    formulariosConfig?: {
        habilitado: boolean;
        modoAsignacion: 'TENANT' | 'USUARIO' | 'NINGUNO';
        soloDios?: boolean;
    };
}

export interface MenuUsuarioItem {
    key: string | null;
    label: string;
    path: string;
    icon: string | null;
    order: number;
}

export interface UserShortcutRoutes {
    admin: string;
    perfil: string;
    membresia: string;
}

export interface PublicNavItem {
    path: string;
    label: string;
    order: number;
}

export interface FooterNavItem {
    path: string;
    label: string;
    order: number;
}

export interface AdminNavItem {
    path: string;
    label: string;
    component: string;
    order: number;
}

export interface AdminNavTreeItem extends AdminNavItem {
    /** Tipo real del nodo (SUITE, MODULO, FORMULARIO, SUBFORMULARIO) resuelto del catálogo por nombre u orden; `tipoNodo` y `codigo` pueden valer "MABS". */
    tipoNodoCodigo?: string;
    id: string;
    tipoNodo: string;
    children: AdminNavTreeItem[];
}

export type AdminActorTipo = 'SUPERADMIN' | 'GLOBAL' | 'CORPORATIVO' | 'CLIENTE' | 'UNKNOWN';

export interface AdminSidebarTreeContext {
    actorTipo: AdminActorTipo;
    sourceCollection: string | null;
    tree: AdminNavTreeItem[];
}

/** Fila del catálogo de rutas de seguridad tal como la entrega la API. */
export type RouteCatalogRow = RouteResponse['data'][number];
