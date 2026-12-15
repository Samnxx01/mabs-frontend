import { lazy, type ReactElement } from 'react';
import { pageModules as _pageModules } from './pageModules';
import type { ComponentMapType } from './hooks/layoutRoutesTipos';

/** Resuelve el nombre de componente que guarda la BD de rutas a su pantalla, con carga diferida. */
export const buildComponentMap = (): ComponentMapType => {
    const map: ComponentMapType = {};

    // 1. Registro automático por nombre de archivo con lazy loading
    for (const [filePath, mod] of Object.entries(_pageModules)) {
        const match = filePath.match(/\/([^/]+)\.tsx$/);
        if (match?.[1]) {
            const baseName = match[1];
            map[baseName] = lazy(() =>
                mod().then((m: Record<string, React.ComponentType<any> | undefined>) => {
                    const Comp = m.default ?? m[baseName];
                    if (!Comp) {
                        console.warn(
                            `[componentMap] "${baseName}" no tiene default ni export nombrado — ${filePath}`,
                        );
                        const Fallback = (): ReactElement => (
                            <div className="p-4 text-sm text-destructive">
                                Componente no disponible: {baseName}
                            </div>
                        );
                        return { default: Fallback };
                    }
                    return { default: Comp };
                }),
            );
        }
    }

    // 2. Aliases: nombres alternativos usados en la BD de rutas
    //    Solo agregar cuando el nombre en BD difiere del nombre del archivo.
    const aliases: Record<string, string> = {
        // Typos históricos en BD
        ParametrizacionCatalogTenant:  'ParametrizacionCatologTenant',
        TenantCorportativo:            'TenantCorporativo',
        tenantCorportativo:            'TenantCorporativo',
        tenantCorporativo:             'TenantCorporativo',
        parametrizacionMenu:           'ParametrizacionMenu',
        RouteUserMenuSettings:         'ParametrizacionMenu',
        TenantGobernanzaCentroModal:   'TenantGobernanzaCentroPage',
        envioCorreos:                  'EnvioCorreos',
        // Alias semántico
        ConfiguracionPerfil:           'Perfil',
        // Dashboard: el archivo se llama Dashboard pero la BD puede enviar DashboardAdmin
        DashboardAdmin:                'Dashboard',
        // Suite/Módulo "Usuarios" y "Administracion" usan GestionUsuarios como componente base
        Usuarios:                      'GestionUsuarios',
        Administracion:                'GestionUsuarios',
        // Productos: wrappers explícitos para público/privado
        ProductosAdmin:                'ProductosPrivado',
        ProductosPrivate:              'ProductosPrivado',
        ProductosPrivados:             'ProductosPrivado',
        GestionProductosAdmin:         'ProductosPrivado',
        PedidosAprobados:              'PedidosAprobadosCarrito',
        PedidosAprobadosCarrito:       'PedidosAprobadosCarrito',
        GestionPedidosAprobados:       'PedidosAprobadosCarrito',
        PedidosCarrito:                'PedidosAprobadosCarrito',
        ProductosPublic:               'ProductosPublico',
        ProductosPublicos:             'ProductosPublico',
        CatalogoProductos:             'ProductosPublico',
        InventarioAdmin:               'Inventario',
        GestionInventario:             'Inventario',
        KardexInventario:              'Inventario',
        InventarioKardex:              'Inventario',
        // Gobernanza: shell interno; la ruta debe usar ParametrosGobernanza o default de GobernanzaModuloDinamico
        GobernanzaModuloPorRuta:       'ParametrosGobernanza',
        TenantGlobal:                'TenantGlobal',
        TenantGlobalOperaciones:     'TenantGlobal',
        MarcoPermisosAfiliado:         'MarcoPermisosAfiliadoParametrizacion',
        TechoPermisosAfiliado:         'MarcoPermisosAfiliadoParametrizacion',
        ParametrizacionMarcoAfiliado:  'MarcoPermisosAfiliadoParametrizacion',
        // Rutas de usuarios/gobernanza en BD sin .tsx homónimo
        UsuariosGobernanza:            'GestionUsuarios',
        UsuariosGobernanzaPerfilCliente: 'Perfil',
        UsuariosGobernanzaAdministracionTenant: 'GestionUsuarios',
        // Nómina Colombia
        Nomina:                        'NominaColombia',
        CalculoNomina:                 'NominaColombia',
        NominaColombiaAdmin:           'NominaColombia',
        LiquidacionNomina:             'NominaColombia',
        // Referidos: dashboard-de-referidos en BD puede apuntar a GestionReferidos.tsx
        DashboardReferidos:            'GestionReferidos',
        ReferidosPanel:                'GestionReferidos',
        ArbolReferidos:                'GestionReferidos',
        // Terceros: la BD puede referenciar el nombre corto del módulo
        Terceros:                      'TercerosCrudModalPage',
        GestionTerceros:               'TercerosCrudModalPage',
    };

    for (const [alias, target] of Object.entries(aliases)) {
        if (map[target] && !map[alias]) {
            map[alias] = map[target];
        }
    }

    // Compatibilidad dirigida: algunas rutas viejas en BD siguen apuntando
    // a RouteUserMenuSettings aunque la pantalla real ahora es ParametrizacionMenu.
    if (map.ParametrizacionMenu) {
        map.RouteUserMenuSettings = map.ParametrizacionMenu;
    }

    // Rutas en BD que apuntan al archivo del modal: sin props el Dialog queda cerrado (pantalla vacía).
    const modalRouteOverrides: Record<string, string> = {
        UsuarioSuperAdminModal: 'UsuarioSuperAdminModalPage',
        UsuarioGlobalModal: 'UsuarioGlobalModalPage',
        TercerosCrudModal: 'TercerosCrudModalPage',
    };
    for (const [routeName, pageName] of Object.entries(modalRouteOverrides)) {
        if (map[pageName]) {
            map[routeName] = map[pageName];
        }
    }

    // Los componentes *Tab de Inventario requieren props del contenedor Inventario.
    // Las rutas dinamicas no suministran props, por lo que deben montar paginas wrapper.
    const inventoryRouteOverrides: Record<string, string> = {
        InventarioAjustesTab: 'InventarioAjustesPage',
        InventarioBodegasTab: 'InventarioBodegasPage',
        InventarioTrmConfiguracionTab: 'InventarioTrmPage',
        InventarioMovimientosTab: 'InventarioMovimientosPage',
        InventarioOrdenComprasTab: 'InventarioOrdenComprasPage',
        InventarioConciliacionTab: 'InventarioConciliacionPage',
    };
    for (const [routeName, pageName] of Object.entries(inventoryRouteOverrides)) {
        if (map[pageName]) {
            map[routeName] = map[pageName];
        }
    }

    return map;
};

export const componentMap = buildComponentMap();
