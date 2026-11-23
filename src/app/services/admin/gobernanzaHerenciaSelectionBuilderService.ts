// Servicio HTTP de GobernanzaHerenciaSelectionBuilder.tsx (extraído del componente para centralizar las llamadas).
import { apiFetch } from '@/app/services/api';

/** Sincroniza la jerarquía de reglas hacia los counters globales de tenant. */
export const postConfigTenantTipoSincronizarJerarquiaCountersGlobales = () =>
    apiFetch('/api/config/tenant/tipo/sincronizar/jerarquia/counters-globales', {
        method: 'POST',
    });
