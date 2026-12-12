import type { EndpointActor, EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';

/** Etiqueta visible del actor que puede usar un endpoint de gobernanza. */
export const etiquetaActorGobernanza = (actor: EndpointActor): string =>
    actor === 'tenantSuperAdmin' ? 'tenantSuperAdmin (DIOS)' : actor === 'tenantGlobal' ? 'tenantGlobal (ADMIN)' : 'Ambos';

/** Texto del botón principal en los formularios del flujo inline, según el método HTTP. */
export const etiquetaEjecutarInline = (endpoint: Pick<EndpointSpec, 'method'>): string => {
    if (endpoint.method === 'GET')
        return 'Consultar';
    if (endpoint.method === 'POST')
        return 'Guardar';
    if (endpoint.method === 'PUT')
        return 'Actualizar';
    if (endpoint.method === 'DELETE')
        return 'Confirmar';
    return 'Ejecutar';
};

/** Título y descripción de la pantalla según el modo (reglas o parámetros). */
export const textosPaginaGobernanza = (isRulesMode: boolean) => ({
    pageTitle: isRulesMode ? 'Reglas Tenant' : 'Parametros Gobernanza',
    pageDescription: isRulesMode
        ? 'Gestiona reglas globales y sincronizacion de permisos desde un flujo enfocado.'
        : 'Administra tenants, permisos y parametros corporativos desde un panel guiado.',
});

/** Contadores del encabezado; el de reglas solo aparece en modo reglas. */
export const estadisticasGobernanza = (totales: {
    vistas: number;
    acciones: number;
    tenants: number;
    contextos: number;
    reglas: number | null;
}) => [
    { label: 'Vistas', value: totales.vistas },
    { label: 'Acciones', value: totales.acciones },
    { label: 'Tenants', value: totales.tenants },
    { label: 'Contextos', value: totales.contextos },
    ...(totales.reglas === null ? [] : [{ label: 'Reglas', value: totales.reglas }]),
];

/** Copia del conjunto con el id agregado o retirado. */
export const alternarEnConjunto = (actual: Set<string>, id: string, marcado: boolean): Set<string> => {
    const next = new Set(actual);
    if (marcado)
        next.add(id);
    else
        next.delete(id);
    return next;
};

/** Copia del registro sin la clave indicada. */
export const sinClave = <V>(registro: Record<string, V>, clave: string): Record<string, V> => {
    const next = { ...registro };
    delete next[clave];
    return next;
};
