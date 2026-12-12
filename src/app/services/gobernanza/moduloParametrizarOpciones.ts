/** Opción de un selector con búsqueda: texto principal, detalle opcional y texto indexado. */
export interface OpcionConDetalle {
    value: string;
    searchText: string;
    principal: string;
    detalle?: string;
}

/** Acciones publicables normalizadas para el selector de acciones. */
export const accionesParaSelectorModulo = (
    acciones: ReadonlyArray<{ accionId: string; method?: string; title?: string }>,
) => acciones.map((a) => ({
    accionId: a.accionId,
    method: String(a.method || 'GET').toUpperCase(),
    title: a.title || a.accionId,
}));

export const opcionesRutaModulo = (
    rutas: ReadonlyArray<{ id: string; name?: string; path?: string; component?: string | null }>,
): OpcionConDetalle[] => rutas.map((r) => ({
    value: r.id,
    searchText: [r.name, r.path, r.component, r.id].filter(Boolean).join(' '),
    principal: r.name || 'Sin nombre',
    detalle: r.path,
}));

export const opcionesConfigModulo = (
    configs: ReadonlyArray<{ value: string; label: string; hint?: string }>,
): OpcionConDetalle[] => configs.map((o) => ({
    value: o.value,
    searchText: [o.label, o.hint].filter(Boolean).join(' '),
    principal: o.label,
    detalle: o.hint,
}));
