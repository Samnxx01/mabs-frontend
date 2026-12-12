import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import { resumenSincronizacion } from '@/app/services/gobernanza/formulario/vistaPermisos';
import { leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';

/** Diagnóstico de sincronización del catálogo en las asignaciones a tenant global. */
export function GobernanzaCamposSincronizacion({ contexto, endpoint }: Pick<GobernanzaCampoProps, 'contexto' | 'endpoint'>) {
  const { syncInfoByEndpoint, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS } = contexto;
  if (!PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id) && endpoint.id !== 'perm-admin-tenant-global') return null;
  const sync = syncInfoByEndpoint[endpoint.id];
  const resumen = sync ? resumenSincronizacion(sync) : null;
  return (
    <div className="rounded-md border border-info/20 bg-info/10 p-3 text-xs text-foreground">
      <p className="mb-2 font-medium">Estado de sincronización del catálogo</p>
      {resumen ? (
          <div className="space-y-2">
            <p>
              Permiso sincronizacion: <span className="font-semibold">{resumen.permitida ? 'HABILITADA (tenantSuperAdmin)' : 'SOLO DIAGNOSTICO'}</span>
            </p>
            <p>
              Contextos: <span className="font-semibold">{resumen.contextos}</span> | Sincronizados:{' '}
              <span className="font-semibold">{resumen.sincronizados}</span> | Rutas activas:{' '}
              <span className="font-semibold">{resumen.rutasActivas}</span> | Pendientes:{' '}
              <span className="font-semibold">{resumen.pendientes}</span>
            </p>
            {resumen.filas.length ? (
              <div className="max-h-36 overflow-auto rounded border border-info/20 bg-card p-2 text-[11px] text-foreground">
                {resumen.filas.map((r: unknown, idx: number) => (
                  <div key={`${leerProp(r, 'tenantGlobal') || 'tg'}-${leerProp(r, 'tenantCorporativo') || 'tc'}-${idx}`} className="mb-2 border-b border-border/80 pb-1 last:mb-0 last:border-b-0">
                    <p>
                      TG: <span className="font-mono">{String(leerProp(r, 'tenantGlobal') || '-')}</span> | TC:{' '}
                      <span className="font-mono">{String(leerProp(r, 'tenantCorporativo') || '-')}</span> | Faltantes:{' '}
                      <span className="font-semibold">{Number(leerProp(r, 'rutasNoAgregadasTotal') || 0)}</span>
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
      ) : <p>Selecciona tenant y ejecuta validacion para ver rutas faltantes.</p>}
    </div>

  );
}
