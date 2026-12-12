/** Clasificación de endpoints que comparten reglas durante la ejecución. */
import { esEndpointAltaTenantPanel } from '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints';

/** Desactivar o eliminar una herencia de tenant global. */
export const esDesactivarOEliminarHerencia = (endpointId: string): boolean => endpointId === 'perm-admin-tenant-global-desactivar' ||
    endpointId === 'perm-admin-tenant-global-eliminar';

/** Endpoints cuyo resultado no se muestra como JSON en pantalla. */
export const ocultaJsonDeResultado = (endpointId: string): boolean => endpointId === 'tenant-actualizar-global-reglas' ||
    endpointId === 'tenant-crear-global-reglas' ||
    endpointId === 'tenant-crear-dios-reglas' ||
    endpointId === 'tenant-actualizar-dios-reglas' ||
    esEndpointAltaTenantPanel(endpointId);
