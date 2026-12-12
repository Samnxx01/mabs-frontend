/**
 * Secciones de la pantalla de perfil y formatos asociados (sin dependencias de interfaz).
 */

export type ClaveSeccionPerfil =
    | 'personal' | 'address' | 'photo' | 'membership' | 'linkVentas'
    | 'linkReferidos' | 'banking' | 'bankCatalog' | 'history';

export interface SeccionPerfil {
    key: ClaveSeccionPerfil;
    label: string;
}

/** Condiciones que habilitan las secciones restringidas. */
export interface VisibilidadPerfil {
    generadorVentas: boolean;
    generadorReferidos: boolean;
    tenantSuperAdmin: boolean;
}

/** Los generadores de enlace se muestran si el techo del rol incluye su vista (parametrizable en «Permisos del techo»). */
export const visibilidadGeneradores = (vistasMenuUsuario: string[]) => ({
    generadorVentas: vistasMenuUsuario.some((p) => p.endsWith('/parametros-ventas/generador-enlace')),
    generadorReferidos: vistasMenuUsuario.some((p) => p.endsWith('/parametros-referidos/dashboard-de-referidos/generador-enlace')),
});

/** Secciones visibles en el orden de la navegación lateral. */
export const construirSeccionesPerfil = ({
    generadorVentas,
    generadorReferidos,
    tenantSuperAdmin,
}: VisibilidadPerfil): SeccionPerfil[] => {
    const secciones: Array<SeccionPerfil & { isVisible: boolean }> = [
        { key: 'personal', label: 'Información Personal', isVisible: true },
        { key: 'address', label: 'Direcciones de Envío', isVisible: true },
        { key: 'photo', label: 'Foto de Perfil', isVisible: true },
        { key: 'membership', label: 'Membresía', isVisible: true },
        { key: 'linkVentas', label: 'Generador enlace ventas', isVisible: generadorVentas },
        { key: 'linkReferidos', label: 'Generador enlace referidos', isVisible: generadorReferidos },
        { key: 'banking', label: 'Cuenta Bancaria', isVisible: true },
        { key: 'bankCatalog', label: 'Bancos Wompi', isVisible: tenantSuperAdmin },
        { key: 'history', label: 'Historial de Pedidos', isVisible: true },
    ];

    return secciones.filter((seccion) => seccion.isVisible).map(({ key, label }) => ({ key, label }));
};

/** Mes y año de alta del usuario, o «N/A» si no se conoce. */
export const formatearMiembroDesde = (fechaCreacion?: string | number | Date | null): string =>
    fechaCreacion
        ? new Date(fechaCreacion).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
        : 'N/A';
