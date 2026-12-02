import { registeredPageNames } from '@/app/router/pageModules';
import React from 'react';

/** Tipos, constantes y utilidades de AdminSidebar, separados del componente y de su hook. */
export const DRAWER_WIDTH = '256px';


export const AYUDA_HUBS: Record<string, string> = {
    'gobernanza': 'Configura roles, permisos, vistas y acceso a modulos del sistema. Desde aqui controlas quien puede ver y hacer que.',
    'vistas públicas': 'Paginas accesibles sin autenticacion: landing, catalogo publico y formularios abiertos al visitante.',
    'vistas privadas': 'Paginas que requieren sesion activa. Solo usuarios registrados y autenticados pueden acceder.',
    'inventario': 'Gestiona stock, movimientos inmutables de kardex, ordenes de compra, bodegas y catalogo de productos.',
    'multi nivel': 'Configura estructuras jerarquicas, redes de distribucion y arboles de referidos multinivel.',
    'bd conexion': 'Parametros de conexion a bases de datos y configuracion tecnica del servidor.',
    'rutas dinamicas': 'Administra y parametriza las rutas del sistema de navegacion generadas dinamicamente.',
    'configuracion': 'Ajustes generales de la plataforma: moneda, comprobantes, parametros globales y preferencias del tenant.',
    'seguridad': 'Control de acceso, politicas de contrasenas, sesiones activas y auditoria de accesos.',
    'usuarios': 'Gestion de cuentas de usuario, perfiles, estados y asignacion de roles.',
    'reportes': 'Informes y estadisticas de operaciones, ventas, inventario y actividad del sistema.',
};


export interface MenuItem {
    label: string;
    icon: React.ReactNode;
    path: string;
}


export interface MenuTreeItem extends MenuItem {
    id: string;
    component: string;
    tipoNodo: string;
    /** Código del catálogo de tipos de nodo (FORMULARIO, SUBFORMULARIO...); lo usa el filtro del menú. */
    tipoNodoCodigo?: string;
    children: MenuTreeItem[];
}


export const buildRegisteredComponentNames = (): Set<string> => {
    const names = new Set<string>(registeredPageNames);
    const aliases: Record<string, string> = {
        ParametrizacionCatalogTenant: 'ParametrizacionCatologTenant',
        TenantCorportativo: 'TenantCorporativo',
        tenantCorportativo: 'TenantCorporativo',
        tenantCorporativo: 'TenantCorporativo',
        parametrizacionMenu: 'ParametrizacionMenu',
        RouteUserMenuSettings: 'ParametrizacionMenu',
        envioCorreos: 'EnvioCorreos',
        ConfiguracionPerfil: 'Perfil',
        DashboardAdmin: 'Dashboard',
        Usuarios: 'GestionUsuarios',
        Administracion: 'GestionUsuarios',
    };
    Object.entries(aliases).forEach(([alias, target]) => {
        if (names.has(target)) names.add(alias);
    });
    return names;
};


export const registeredComponentNames = buildRegisteredComponentNames();
