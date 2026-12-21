import React from 'react';
import { construirConfiguracionTenant } from '@/app/services/gobernanza/configuracionTenantVista';
import { consultarConfiguracionTenantSa, consultarHerenciasTenantSa, consultarReglasTenantSa } from '@/app/services/gobernanza/consultaTenantSaService';
import { construirHerenciasTenant, construirReglasTenant } from '@/app/services/gobernanza/permisosTenantVista';
import type { OpcionAltaTenant } from '@/app/services/gobernanza/altaTenantResultadoVista';
import type { SaJerarquiaMeta } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { ConsultaTenantDialog } from './ConsultaTenantDialog';
import { FilasResultado } from './FilasResultado';
import { PermisosTenantLista } from './PermisosTenantLista';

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
      <ConsultaTenantDialog {...comunes} boton="Ver regla" titulo="Regla del tenant" descripcion="Consulta la regla activa de cada tenant SuperAdmin. Aquí no se modifica nada." consultar={consultarReglasTenantSa}>
        {(reglas) => <PermisosTenantLista permisos={construirReglasTenant(reglas, selects)} vacio="Este tenant no tiene ninguna regla activa." />}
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
