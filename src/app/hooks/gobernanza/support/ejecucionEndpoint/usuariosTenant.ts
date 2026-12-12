/** Altas y actualizaciones de usuarios tenant: jerarquía, corporativo y normalización del cuerpo. */
import { gobernanzaEntityId } from '@/app/services/gobernanza/support/gobernanzaEntityId';
import { parseGobernanzaBooleanField, resolverNvlGeneracionMeta } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { esEndpointCreacionSaDocumento } from '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { RunEndpointDeps, SolicitudEndpoint } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';

/** Endpoints que envían datos de usuario tenant y comparten estas reglas. */
export const usaDatosUsuarioTenant = (endpointId: string): boolean => endpointId === 'tenant-crear-global-usuario' ||
    esEndpointCreacionSaDocumento(endpointId) ||
    endpointId === 'tenant-actualizar-global' ||
    endpointId === 'tenant-global-actualizar-propio';

/** Normaliza identificadores y aplica las reglas de nivel, corporativo y referencia de tenant global. */
export function aplicarDatosUsuarioTenant(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: Pick<RunEndpointDeps, 'tenantGlobalActor' | 'tenantGlobalSelects' | 'saJerarquiaConCorporativo'>): void {
    const { tenantGlobalActor, tenantGlobalSelects, saJerarquiaConCorporativo } = deps;
    const { body } = solicitud;
    const ownerTypeDisabled = !!String(body.coporativo || '').trim();
    if (ownerTypeDisabled) {
        delete body.ownerType;
    }
    if (endpoint.id === 'tenant-crear-global-usuario') {
        delete body.nvlGeneracionTenant;
        const esSuperAdminUsuario = Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        if (Array.isArray(body.accionesUsu)) {
            body.accionesUsu = body.accionesUsu.map((id: unknown) => gobernanzaEntityId(id)).filter(Boolean);
        }
        for (const key of ['coporativo', 'tenantGlobalRef', 'apisDominios', 'rolesMabs', 'rolGlobal'] as const) {
            if (body[key])
                body[key] = gobernanzaEntityId(body[key]);
        }
        if (!esSuperAdminUsuario && 'tenantGlobalRef' in body) {
            const autoRef = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (autoRef)
                body.tenantGlobalRef = gobernanzaEntityId(autoRef);
        }
    }
    if (esEndpointCreacionSaDocumento(endpoint.id) ||
        endpoint.id === 'tenant-actualizar-global' ||
        endpoint.id === 'tenant-global-actualizar-propio') {
        if (Array.isArray(body.accionesUsu)) {
            body.accionesUsu = body.accionesUsu.map((id: unknown) => gobernanzaEntityId(id)).filter(Boolean);
        }
        for (const key of [
            'nvlGeneracionTenant',
            'tipo_tenant',
            'coporativo',
            'apisDominios',
            'rolesMabs',
            'rolGlobal',
            'ownerType',
            'tenantGlobalRef',
        ] as const) {
            if (body[key])
                body[key] = gobernanzaEntityId(body[key]);
        }
        const selectedNvlId = String(body.nvlGeneracionTenant || '').trim();
        const selectedNvlOptRun = (tenantGlobalSelects.nvlGeneracionTenant || []).find((opt) => opt.id === selectedNvlId);
        const nvlRun = resolverNvlGeneracionMeta(selectedNvlOptRun);
        const nvlEsLibre = nvlRun.esLibre;
        const nvlPermiteCorporativo = nvlRun.esTenantGlobal || nvlRun.esTenantCorporativo;
        const nvlEsTenantCorporativo = nvlRun.esTenantCorporativo;
        const esSuperAdmin = Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        const esTenantGlobal = Boolean(String(tenantGlobalActor?.tenantGlobalId || '').trim()) && !esSuperAdmin;
        if (esSuperAdmin &&
            saJerarquiaConCorporativo &&
            nvlPermiteCorporativo &&
            !String(body.tipo_tenant || '').trim()) {
            const autoTipo = String(tenantGlobalActor?.tipoTenantAutoId || '').trim();
            if (autoTipo)
                body.tipo_tenant = gobernanzaEntityId(autoTipo);
        }
        if (esSuperAdmin &&
            saJerarquiaConCorporativo &&
            nvlPermiteCorporativo &&
            !String(body.coporativo || '').trim()) {
            const autoCorp = String(tenantGlobalActor?.corporativoJerarquiaAutoId || '').trim() ||
                (tenantGlobalSelects.coporativo?.length === 1
                    ? String(tenantGlobalSelects.coporativo[0]?.id || '').trim()
                    : '');
            if (autoCorp)
                body.coporativo = gobernanzaEntityId(autoCorp);
        }
        if (esTenantGlobal && nvlEsLibre && String(body.coporativo || '').trim()) {
            throw new Error('NVL 0 / LIBRE con scope solo tenantGlobal: no envíes corporativo aquí; jerarquía sin tenantSuperAdmin en JWT se valida por otro flujo (código de jerarquía).');
        }
        if (esTenantGlobal && !nvlEsLibre && nvlPermiteCorporativo && !String(body.coporativo || '').trim()) {
            throw new Error('Completa: Corporativo (empresa)');
        }
        if (esSuperAdmin &&
            !saJerarquiaConCorporativo &&
            !nvlEsLibre &&
            nvlPermiteCorporativo &&
            !String(body.coporativo || '').trim()) {
            throw new Error('Selecciona corporativo (empresa) para NVL 1 o NVL 2');
        }
        if (!nvlEsTenantCorporativo && 'tenantGlobalRef' in body) {
            delete body.tenantGlobalRef;
        }
        if (esTenantGlobal && nvlEsTenantCorporativo) {
            const autoRef = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (autoRef) {
                body.tenantGlobalRef = gobernanzaEntityId(autoRef);
            }
        }
        const refsDisponibles = tenantGlobalSelects.tenantGlobalRef || [];
        const debeExigirTenantGlobalRef = esTenantGlobal && nvlEsTenantCorporativo && refsDisponibles.length > 0;
        if (debeExigirTenantGlobalRef && !String(body.tenantGlobalRef || '').trim()) {
            throw new Error('Completa: Tenant global ref');
        }
    }
}

/** Altas de tenantSuperAdmin: booleanos, alcance según el rol y rol en mayúsculas. */
export function normalizarAltaSuperAdmin(endpoint: EndpointSpec, solicitud: SolicitudEndpoint): void {
    const { body } = solicitud;
    if ('parametrizarTenantSuperAdmin' in body) {
        const parsed = parseGobernanzaBooleanField(body.parametrizarTenantSuperAdmin);
        if (parsed === undefined)
            delete body.parametrizarTenantSuperAdmin;
        else
            body.parametrizarTenantSuperAdmin = parsed;
    }
    if ('canReferir' in body) {
        const parsed = parseGobernanzaBooleanField(body.canReferir);
        if (parsed === undefined)
            delete body.canReferir;
        else
            body.canReferir = parsed;
    }
    if (endpoint.id === 'tenant-superadmin-insert-rol-admin') {
        delete body.tenantGlobal;
        delete body.tenantCorporativo;
    }
    if (endpoint.id === 'tenant-superadmin-insert-rol-tenant' || endpoint.id === 'tenant-superadmin-insert-rol-admin') {
        const rol = String(body.rol || '').trim().toUpperCase();
        if (rol)
            body.rol = rol;
    }
}
