import { gobernanzaEntityId } from '@/app/services/gobernanza/support/gobernanzaEntityId';
import { esEndpointCreacionSaDocumento } from '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints';

export type OpcionAltaTenant = { id: string; label: string; rol?: string; meta?: Record<string, string | number | undefined> };

/** Etiqueta de la opción que corresponde al id (o al rol); si no hay, el propio id. */
export function etiquetaDeOpcion(opciones: OpcionAltaTenant[] = [], rawId: unknown): string {
    const id = gobernanzaEntityId(rawId) || String(rawId ?? '').trim();
    if (!id) return '';
    const hit = opciones.find((o) => gobernanzaEntityId(o.id) === id || o.id === id);
    return String(hit?.label || hit?.rol || '').trim() || id;
}

function extraerPayload(response: unknown): Record<string, unknown> | null {
    if (!response || typeof response !== 'object') return null;
    const root = response as Record<string, unknown>;
    if (root.data && typeof root.data === 'object') return root.data as Record<string, unknown>;
    return root;
}

/** Acciones devueltas por el API o, si no vienen, las escritas en el formulario separadas por coma. */
function accionIdsDesdePayload(payload: Record<string, unknown> | null, formFields: Record<string, string>): string[] {
    const fromApi = payload?.accionesUsu;
    if (Array.isArray(fromApi) && fromApi.length) {
        return fromApi.map((x) => gobernanzaEntityId(x) || String(x ?? '').trim()).filter(Boolean);
    }
    return String(formFields.accionesUsu || '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
}

/** Resumen del tenant recién creado; nulo cuando la respuesta no describe un documento. */
export const construirResultadoAltaTenant = (datos: {
    endpointId: string;
    response: unknown;
    formFields: Record<string, string>;
    selects: Record<string, OpcionAltaTenant[]>;
}) => {
    const { endpointId, response, formFields, selects } = datos;
    const root = response && typeof response === 'object' ? (response as Record<string, unknown>) : null;
    const payload = extraerPayload(response);
    const codigoJerarquia = String(payload?.codigoJerarquia || '').trim();
    if (!payload || (!codigoJerarquia && !payload.iud && !payload._id)) return null;

    const rolRaw = payload.rolGlobal ?? formFields.rolGlobal ?? payload.rolesMabs ?? formFields.rolesMabs;
    const rolLabel = etiquetaDeOpcion(selects.rolesGlobales ?? selects.rolesMabs, rolRaw);
    const accionIds = accionIdsDesdePayload(payload, formFields);
    const acciones = accionIds.map((id) => ({
        id,
        label: etiquetaDeOpcion(selects.accionesUsu, id),
    }));

    const collection = String(payload._collectionDestino || '').trim();
    const esSa = collection === 'tenantSuperTenant' || esEndpointCreacionSaDocumento(endpointId);

    return {
        msg: String(root?.msg || 'Tenant creado correctamente').trim(),
        codigoJerarquia,
        codigoPadre: String(payload.codigoPadre || '').trim() || null,
        secuenciaJerarquia:
            payload.secuenciaJerarquia != null && payload.secuenciaJerarquia !== ''
                ? Number(payload.secuenciaJerarquia)
                : null,
        tenantId: gobernanzaEntityId(payload.iud ?? payload._id) || null,
        estado: payload.estado !== false,
        tipoDestino: esSa ? 'Tenant SuperAdmin' : 'Tenant Global',
        rolLabel,
        acciones,
    };
};
