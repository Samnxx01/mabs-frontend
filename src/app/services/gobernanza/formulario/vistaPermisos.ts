import { comoObjeto, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import { rutasPendientesSincronizar } from '@/app/services/gobernanza/conteosGobernanza';

/** Cifras del panel de sincronización del catálogo a partir de la respuesta de validación. */
export const resumenSincronizacion = (sync: unknown) => {
    const resumen = comoObjeto(leerProp(sync, 'sincronizacionResumen'));
    const sincronizacion = leerProp(sync, 'sincronizacion');
    const filas = Array.isArray(sincronizacion) ? sincronizacion : [];
    return {
        permitida: leerProp(sync, 'sincronizacionPermitida'),
        contextos: Number(resumen?.contextos || filas.length || 0),
        sincronizados: Number(resumen?.contextosSincronizados || 0),
        rutasActivas: Number(resumen?.rutasActivasTotal || 0),
        pendientes: rutasPendientesSincronizar(filas),
        filas,
    };
};

/** Divide el catálogo corporativo entre los tipos por defecto (bloqueados) y los propios. */
export const separarCatalogoPorDefecto = <T extends { esDefault?: unknown }>(items: T[]) => ({
    porDefecto: items.filter((c) => c.esDefault),
    propios: items.filter((c) => !c.esDefault),
});

/** Tenant y alcance que usa el panel de usuarios destino según el actor sea tenant global o SuperAdmin. */
export const alcanceUsuariosDestino = (datos: {
    esTenantGlobal: boolean;
    tenantGlobalActorId: unknown;
    tenantGlobalElegido: string;
    corporativoElegido: string;
}) => {
    const tgId = datos.esTenantGlobal
        ? String(datos.tenantGlobalActorId || '').trim()
        : datos.tenantGlobalElegido;
    return { tgId, scopeId: datos.esTenantGlobal ? datos.corporativoElegido : tgId };
};
