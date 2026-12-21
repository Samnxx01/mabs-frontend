import React from 'react';
import type { PermisosTenant } from '@/app/services/gobernanza/permisosTenantVista';
import { FilasResultado } from './FilasResultado';
import { VistaTable } from './reglas-forms/ReglaDetailPanel';

/** Reglas o herencias de un tenant: sus datos y las vistas que incluyen. */
export function PermisosTenantLista({ permisos, vacio }: { permisos: PermisosTenant[]; vacio: string }): React.ReactElement {
  if (!permisos.length) return <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{vacio}</p>;
  return (
    <div className="space-y-4">
      {permisos.map((permiso) => (
        <section key={permiso.clave} className="space-y-4 rounded-lg border border-border p-4">
          <h3 className="text-sm font-semibold text-foreground">{permiso.titulo}</h3>
          <FilasResultado filas={permiso.filas} />
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Vistas ({permiso.vistas.length})</p>
            {permiso.vistas.length ? <VistaTable vistas={permiso.vistas} /> : <p className="text-sm text-foreground">Sin vistas asignadas.</p>}
          </div>
        </section>
      ))}
    </div>
  );
}
