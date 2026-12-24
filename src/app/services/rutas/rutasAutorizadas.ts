/** Resuelve las rutas que React Router registra para el actor actual. */
import { getAuthToken } from '@/app/services/sesionService';
import { normalizeRoutePath, toRelativeRoutePath } from '../routePathNormalizer';
import { flattenAdminRoutes } from './arbolAdmin';
import { fetchAllSecurityRoutes, fetchMergedSecurityRouteCatalog } from './catalogoSeguridad';
import {
    isAdminLayout,
    isHybridSecurityRoute,
    isPublicCatalogRoute,
    isStorefrontHybridRoute,
    normalizeAdminRouteComponent,
    normalizeLayout,
    resolvePrivateStandaloneRoutes,
} from './clasificacionRutas';
import { resolveAdminActorTipoFromToken } from './contextoActorRutas';
import { debeAplicarFiltroHerenciaSuperAdmin, getHerenciaAdminPermitida } from './herenciaAdmin';
import { getAdminSidebarTreeWithContext } from './sidebarAdmin';
import { registrarDatoDiagnostico } from '@/app/router/redireccionDiagnostico';
import type { AdminNavTreeItem, AdminRouteConfig, AuthorizedRoutes, RouteCatalogRow } from './rutasTipos';

/**
 * Rutas públicas, de autenticación, híbridas, privadas fuera de `/admin` y del panel, ya filtradas por herencia.
 * `loadFailed` distingue una carga fallida de un usuario sin accesos.
 */
export const getAuthorizedRoutes = async (): Promise<AuthorizedRoutes> => {
    try {
        const token = getAuthToken();
        const hasToken = Boolean(token);
        const actorTipo = resolveAdminActorTipoFromToken();
        const warnings: Array<{ code: string; message: string }> = [];

        const catalogRows = await fetchMergedSecurityRouteCatalog(hasToken);
        if (!catalogRows.length) {
            return { publicRoutes: [], adminRoutes: [], authRoutes: [], hybridStorefrontRoutes: [], hybridAdminShellRoutes: [], loadFailed: true };
        }

        const normalizeComponent = (name: string, path = '') =>
            normalizeAdminRouteComponent(name, path);

        const mapRowToRouteConfig = (r: RouteCatalogRow) => ({
            path: toRelativeRoutePath(r.path),
            component: normalizeComponent(r.component, r.path),
        });

        const hybridStorefrontRoutes = catalogRows
            .filter(isStorefrontHybridRoute)
            .map(mapRowToRouteConfig);

        const hybridAdminShellRoutes = catalogRows
            .filter((route) => isHybridSecurityRoute(route) && !isStorefrontHybridRoute(route))
            .map(mapRowToRouteConfig);

        const hybridPaths = new Set([
            ...hybridStorefrontRoutes.map((r) => r.path),
            ...hybridAdminShellRoutes.map((r) => r.path),
        ]);

        // PUBLIC: layout público clásico + rutas del navbar con renderTag publico-view
        const publicRoutes = catalogRows
            .filter(isPublicCatalogRoute)
            .map(mapRowToRouteConfig);

        // AUTH
        const authRoutes = catalogRows
            .filter(r => r.estadoRuta && normalizeLayout(r.layout) === "authlayout" && !hybridPaths.has(toRelativeRoutePath(r.path)))
            .map(mapRowToRouteConfig);

        // ADMIN: priorizar el arbol autorizado backend para evitar desalineacion
        // entre sidebar y rutas registradas en React Router.
        let adminRoutes: AdminRouteConfig[] = [];
        let privateStandaloneRoutes: Array<{ path: string; component: string }> = [];
        if (hasToken) {
            const adminResult = await fetchAllSecurityRoutes(true);
            const adminResultData = adminResult?.data;
            const adminCatalogRows = (adminResultData && adminResultData.length > 0) ? adminResultData : catalogRows;
            const [{ tree }, herencia] = await Promise.all([
                getAdminSidebarTreeWithContext(),
                getHerenciaAdminPermitida(),
            ]);

            const mapNode = (node: AdminNavTreeItem): AdminRouteConfig => ({
                path: toRelativeRoutePath(node.path.replace(/^\/admin\/?/i, '')),
                pathGuardado: node.path,
                component: normalizeComponent(node.component, node.path),
                ...(node.children?.length ? { children: node.children.map(mapNode) } : {}),
            });

            if (tree.length > 0) {
                adminRoutes = tree.map(mapNode);
            }

            const adminSource = adminCatalogRows.filter((r) => r.estadoRuta && isAdminLayout(r.layout));
            const hasHerenciaAdmin = herencia.idsPermitidos.size > 0 || herencia.pathsPermitidos.size > 0;
            const aplicarHerencia = await debeAplicarFiltroHerenciaSuperAdmin(actorTipo, herencia.tieneAsignacion);
            const filtrarPorHerencia = aplicarHerencia;
            registrarDatoDiagnostico('calculoRutasAdmin', {
                actorTipo,
                filtraPorHerencia: filtrarPorHerencia,
                tieneHerenciaEnApi: herencia.tieneAsignacion,
                vistasEnHerenciaApi: herencia.idsPermitidos.size,
                filasCatalogoAdmin: adminCatalogRows.length,
                filasCatalogoAdminActivas: adminSource.length,
                catalogoIncluyeNotas: adminCatalogRows.some((r) => /notas-debido-y-credito/i.test(String(r.path || ''))),
                herenciaIncluyeNotas: Array.from(herencia.pathsPermitidos).some((p) => /notas-debido-y-credito/i.test(p)),
                nodosArbolSidebar: tree.length,
                filasExcluidasDelCatalogo: adminCatalogRows
                    .filter((r) => !(r.estadoRuta && isAdminLayout(r.layout)))
                    .map((r) => ({ path: r.path, estadoRuta: r.estadoRuta, layout: r.layout })),
                filaNotas: adminCatalogRows
                    .filter((r) => /notas-debido-y-credito/i.test(String(r.path || '')))
                    .map((r) => ({ path: r.path, estadoRuta: r.estadoRuta, layout: r.layout, component: r.component })),
                hora: new Date().toISOString(),
            });
            let adminFiltrado = filtrarPorHerencia
                ? adminSource.filter((r) => {
                    const routeIds = [r._id, r.iud]
                      .map((value) => String(value || '').trim())
                      .filter(Boolean);
                    if (routeIds.some((routeId) => herencia.idsPermitidos.has(routeId))) return true;
                    const rel = toRelativeRoutePath(String(r.path || '').replace(/^\/admin\/?/i, ''));
                    const pathCandidates = [
                      normalizeRoutePath(r.path),
                      normalizeRoutePath(`/${rel}`),
                      normalizeRoutePath(`/admin/${rel}`),
                    ];
                    if (pathCandidates.some((p) => herencia.pathsPermitidos.has(p))) return true;

                    // Compatibilidad acotada para el formulario nuevo de facturación:
                    // hereda acceso solo del módulo padre ya autorizado por el JWT.
                    // No habilita otros hijos ni otras ramas del árbol administrativo.
                    const routePathNorm = normalizeRoutePath(r.path).toLowerCase();
                    const facturaMembresiaPath = '/admin/multi-nivel/parametros-referidos/facturacion';
                    if (routePathNorm !== facturaMembresiaPath) return false;

                    const parentPaths = [
                      '/admin/multi-nivel/parametros-referidos',
                      '/multi-nivel/parametros-referidos',
                    ].map((path) => normalizeRoutePath(path));
                    const parentPathAutorizado = parentPaths.some((path) => herencia.pathsPermitidos.has(path));
                    if (parentPathAutorizado) return true;

                    const parentRow = adminSource.find((candidate) => {
                      const candidatePath = normalizeRoutePath(candidate.path).toLowerCase();
                      return candidatePath === '/admin/multi-nivel/parametros-referidos';
                    });
                    const parentIds = [parentRow?._id, parentRow?.iud]
                      .map((value) => String(value || '').trim())
                      .filter(Boolean);
                    return parentIds.some((parentId) => herencia.idsPermitidos.has(parentId));
                })
                : actorTipo === 'SUPERADMIN'
                  ? adminSource
                  : [];

            /**
             * Si jerarquía obliga filtro pero IDs/rutas no alinean con listado de herencias (p. ej. path con/sin /admin),
             * quedaría 0 rutas → React Router no registra /admin y cualquier URL muestra 404 real.
             * Rescate: catálogo admin completo (mismo criterio que si no hubiera herencia en API).
             */
            if (filtrarPorHerencia && adminFiltrado.length === 0 && adminSource.length > 0) {
                warnings.push({
                    code: 'SIN_VISTAS_HEREDADAS',
                    message: hasHerenciaAdmin
                        ? 'Las vistas heredadas asignadas no autorizan rutas administrativas para este usuario.'
                        : 'El usuario no tiene vistas heredadas asociadas a su alcance tenant.',
                });
                adminFiltrado = [];
            }

            // Mantener el path original de los subformularios privados fuera de /admin.
            // La lista ya pasó por el mismo filtro de herencia que las rutas del panel.
            privateStandaloneRoutes = resolvePrivateStandaloneRoutes(adminFiltrado);

            if (tree.length === 0) {
                adminRoutes = adminFiltrado.map((r) => ({
                    path: toRelativeRoutePath(String(r.path || '').replace(/^\/admin\/?/i, '')),
                    pathGuardado: String(r.path || ''),
                    component: normalizeComponent(r.component, r.path),
                }));
            } else {
                const existingPaths = new Set(
                    flattenAdminRoutes(adminRoutes).map((route) => normalizeRoutePath(`/admin/${route.path.replace(/^\//, '')}`))
                );

                const rutasFaltantes = adminFiltrado
                    .map((r) => ({
                        path: toRelativeRoutePath(String(r.path || '').replace(/^\/admin\/?/i, '')),
                        pathGuardado: String(r.path || ''),
                        component: normalizeComponent(r.component, r.path),
                    }))
                    .filter((r) => {
                        const normalized = normalizeRoutePath(`/admin/${String(r.path || '').replace(/^\//, '')}`);
                        return r.path && !existingPaths.has(normalized);
                    });

                if (rutasFaltantes.length) {
                    adminRoutes = [...adminRoutes, ...rutasFaltantes];
                }
            }

        }

        /** Ubicación de una ruta dentro del árbol registrado: 'raiz' si es de primer nivel o el path de su padre. */
        const ubicarEnArbol = (patron: RegExp): string | null => {
            let ubicacion: string | null = null;
            const recorrer = (items: AdminRouteConfig[], padre: string): void => {
                items.forEach((item) => {
                    if (patron.test(String(item.path || ''))) ubicacion = padre;
                    if (Array.isArray(item.children)) recorrer(item.children, String(item.path || ''));
                });
            };
            recorrer(adminRoutes, 'raiz');
            return ubicacion;
        };
        registrarDatoDiagnostico('resultadoRutasAdmin', {
            notasUbicadaBajo: ubicarEnArbol(/notas-debido-y-credito\/?$/i),
            conceptosUbicadaBajo: ubicarEnArbol(/configuracion-de-conceptos\/?$/i),
            totalAdminRoutes: flattenAdminRoutes(adminRoutes).length,
            notasEnAdminRoutes: flattenAdminRoutes(adminRoutes).some((r) => /notas-debido-y-credito\/?$/i.test(String(r.path || ''))),
            conceptosEnAdminRoutes: flattenAdminRoutes(adminRoutes).some((r) => /configuracion-de-conceptos\/?$/i.test(String(r.path || ''))),
            rutasNotasYConceptos: flattenAdminRoutes(adminRoutes).map((r) => r.path).filter((p) => /notas|conceptos/i.test(String(p || ''))),
            totalPrivateStandalone: privateStandaloneRoutes.length,
        });
        return { publicRoutes, authRoutes, adminRoutes, privateStandaloneRoutes, hybridStorefrontRoutes, hybridAdminShellRoutes, warnings };

    } catch (error) {
        console.error("Error al obtener rutas autorizadas:", error);
        return { publicRoutes: [], adminRoutes: [], authRoutes: [], hybridStorefrontRoutes: [], hybridAdminShellRoutes: [], loadFailed: true };
    }
};
