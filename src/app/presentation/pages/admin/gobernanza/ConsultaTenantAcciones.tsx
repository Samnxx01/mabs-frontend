import React from 'react';
import { construirConfiguracionTenant } from '@/app/services/gobernanza/configuracionTenantVista';
import { consultarConfiguracionTenantSa, consultarHerenciasTenantSa, consultarReglasTenantSa } from '@/app/services/gobernanza/consultaTenantSaService';
import { construirHerenciasTenant, construirReglasTenant } from '@/app/services/gobernanza/permisosTenantVista';
import type { OpcionAltaTenant } from '@/app/services/gobernanza/altaTenantResultadoVista';
import type { SaJerarquiaMeta } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { ConsultaTenantDialog } from './ConsultaTenantDialog';
import { FilasResultado } from './FilasResultado';
import { PermisosTenantLista } from './PermisosTenantLista';
import { agruparReglasPorUsuario } from '@/app/services/gobernanza/reglasPorUsuario';

type Props = {
  tipo: 'configuracion' | 'reglas' | 'herencias';
  tenants: Array<{ id: string; label: string }>;
  jerarquia: SaJerarquiaMeta[];
  selects: Record<string, OpcionAltaTenant[]>;
  tenantSugerido: string;
};

/** Consulta por tenant que corresponde a cada página: su configuración, sus reglas o sus herencias. */
export function ConsultaTenantAcciones({ tipo, tenants, jerarquia, selects, tenantSugerido }: Props): React.ReactElement {
  const comunes = { tenants, tenantSugerido };
  if (tipo === 'reglas') {
    return (
      <ConsultaTenantDialog {...comunes} boton="Ver regla" titulo="Regla del tenant" descripcion="Consulta las reglas activas por usuario del tenant SuperAdmin. Solo lectura." consultar={consultarReglasTenantSa}>
        {(reglas, tenantId) => {
          const grupos = agruparReglasPorUsuario(reglas, construirReglasTenant(reglas, selects), jerarquia.find((sa) => sa.id === tenantId));
          if (!grupos.length) return <p className="text-sm">Este tenant no tiene ninguna regla activa.</p>;
          return (
            <div key={tenantId} className="space-y-3">
              {grupos.map(({ clave, nombre, reglas: asignadas }) => (
                <details key={clave} open={grupos.length === 1} className="rounded-lg border border-border">
                  <summary className="cursor-pointer break-words p-3 text-sm font-semibold">
                    {nombre}
                    <span className="ml-2 inline-block text-xs font-normal text-muted-foreground">
                      {asignadas.length === 1 ? '1 regla' : asignadas.length + ' reglas'}
                    </span>
                  </summary>
                  <div className="px-3 pb-3">
                    <PermisosTenantLista permisos={asignadas} vacio="Sin reglas asignadas." />
                  </div>
                </details>
              ))}
            </div>
          );
        }}
      </ConsultaTenantDialog>
    );
  }
  if (tipo === 'herencias') {
    return (
      <ConsultaTenantDialog {...comunes} boton="Ver herencia" titulo="Herencia del tenant" descripcion="Consulta la herencia activa de cada tenant SuperAdmin. Aquí no se modifica nada." consultar={consultarHerenciasTenantSa}>
        {(herencias, tenantId) => <PermisosTenantLista permisos={construirHerenciasTenant(herencias, jerarquia.find((sa) => sa.id === tenantId))} vacio="Este tenant no tiene ninguna herencia activa." />}
      </ConsultaTenantDialog>
    );
  }
  return (
    <ConsultaTenantDialog {...comunes} boton="Ver configuración" titulo="Configuración del tenant" descripcion="Consulta lo que tiene guardado cada tenant SuperAdmin. Aquí no se modifica nada." consultar={consultarConfiguracionTenantSa}>
      {(detalle, tenantId) => (
        <div className="rounded-lg border border-border p-4">
          <FilasResultado filas={construirConfiguracionTenant(detalle, selects, jerarquia.find((sa) => sa.id === tenantId))} />
        </div>
      )}
    </ConsultaTenantDialog>
  );
}
