import {
    buildGroupedVistas,
    buildSuiteSummaryLabel,
    buildVistaLocationMap,
    getEntityId,
    getEntityLabel,
    type NodoRuta,
    type VistaItem,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

/** Documento de usuario populado dentro de una herencia (asignado a, asignado por o creado por). */
export type DocumentoUsuario = Record<string, unknown>;

export interface AccionDetalle {
    id: string;
    label: string;
    method: string;
}

const comoDocumento = (valor: unknown): DocumentoUsuario | null =>
    valor && typeof valor === 'object' ? (valor as DocumentoUsuario) : null;

/** Todo lo que muestra el detalle de una herencia asociada, ya normalizado a texto. */
export const construirDetalleHerencia = (
    row: any,
    rutasJerarquia: NodoRuta[],
    tenantGlobales: ReadonlyArray<{ id?: string; label?: string }>,
) => {
    const vistasDetalle: VistaItem[] = (Array.isArray(row?.vistas) ? row.vistas : [])
        .map((vista: any) => ({
            id: getEntityId(vista),
            label: String(vista?.name || vista?.path || getEntityId(vista)).trim(),
            path: String(vista?.path || '').trim(),
        }))
        .filter((v: VistaItem) => v.id);

    const accionesDetalle: AccionDetalle[] = (Array.isArray(row?.acciones) ? row.acciones : [])
        .map((accion: any) => ({
            id: String(accion?._id || accion || '').trim(),
            label: String(accion?.etiquetas || accion?.method || accion?._id || accion || '').trim(),
            method: String(accion?.method || '').trim(),
        }))
        .filter((a: AccionDetalle) => a.id);

    // Agrupar vistas por suite y módulo (con respaldo por path).
    const { byId, byPath } = buildVistaLocationMap(rutasJerarquia);
    const { suiteGroups, sinSuite } = buildGroupedVistas(vistasDetalle, byId, byPath);

    const tgId = getEntityId(row?.tenantGlobal);
    const tgFromState = tenantGlobales.find((tenant) => String(tenant.id || '').trim() === tgId);
    const tgLabel = (tgFromState
        ? String(tgFromState.label || '').trim().split('|')[0].trim()
        : getEntityLabel(row?.tenantGlobal)) || tgId || '-';
    const tcId = getEntityId(row?.tenantCorporativo);
    const uDoc = comoDocumento(row?.usuarioId);

    return {
        vistasDetalle,
        accionesDetalle,
        suiteGroups,
        sinSuite,
        suiteSummary: buildSuiteSummaryLabel(suiteGroups as Map<string, { suiteName: string }>, sinSuite.length),
        tgLabel,
        tcId,
        tcLabel: getEntityLabel(row?.tenantCorporativo) || tcId || '-',
        fuenteHerencia: String(row?.fuenteHerencia || row?.fuente || 'tenantGlobal').trim(),
        rolHerencia: String(row?.rolId?.rol || row?.rolId?.name || row?.rolId || '-').trim(),
        uDoc,
        usuarioHerencia: String(uDoc?.correo || uDoc?.nombre || uDoc?.name || uDoc?._id || '-').trim(),
        perfilGlobal: comoDocumento(uDoc?.perfilGlobal),
        perfilSuperAdmin: comoDocumento(uDoc?.perfilSuperAdmin),
        asignadoPor: comoDocumento(row?.asignadoPor),
        creadoPor: comoDocumento(row?.creadoPor),
    };
};

/** Nombre y línea de datos de un perfil; nulo cuando no trae ningún campo. */
export const datosDePerfil = (perfil: unknown): { nombre: string; detalle: string | null } | null => {
    const p = comoDocumento(perfil);
    if (!p || !Object.keys(p).length) return null;
    return {
        nombre: [p.nombre, p.apellido].filter(Boolean).join(' ') || '—',
        detalle: [p.cc ? `CC ${p.cc}` : '', p.telefono ? `Tel ${String(p.telefono)}` : '', p.direccion ? String(p.direccion) : '']
            .filter(Boolean)
            .join(' · ') || null,
    };
};

/** Agrega o quita la vista de la selección, conservando el orden de marcado. */
export const alternarVistaSeleccionada = (actuales: readonly string[], vistaId: string): string[] =>
    actuales.includes(vistaId) ? actuales.filter((id) => id !== vistaId) : [...actuales, vistaId];

/** Explica qué petición se enviará según el endpoint y las vistas marcadas. */
export const mensajeQuitarVistas = (esEliminacion: boolean, marcadas: number): string => {
    const plural = marcadas === 1 ? '' : 's';
    if (marcadas > 0) {
        return esEliminacion
            ? `Se enviará PATCH para quitar ${marcadas} vista${plural} de la herencia (no borra el documento completo).`
            : `Se enviará PATCH con vistaIds (${marcadas} vista${plural}).`;
    }
    return esEliminacion
        ? 'Sin vistas marcadas: eliminación definitiva del registro (DELETE …/force).'
        : 'Sin vistas marcadas: se desactiva la herencia completa (DELETE del documento).';
};
