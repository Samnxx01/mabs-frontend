// Registro visual: los metadatos y resolutores de IDs se comparten desde config.
export * from '@/app/config/gobernanza/support/permisos-forms/gobernanzaPermisosFormRegistry';
import { GobernanzaFormularioPorRuta } from '@/app/presentation/pages/admin/gobernanza/GobernanzaFormularioPorRuta';
import { PermAdminActualizarHerenciaSaForm } from '@/app/presentation/pages/admin/gobernanza/permisos-forms/PermAdminActualizarHerenciaSaForm';
import { PermAdminCrearHerenciaForm } from '@/app/presentation/pages/admin/gobernanza/permisos-forms/PermAdminCrearHerenciaForm';
import { PermAdminDesactivarHerenciaForm } from '@/app/presentation/pages/admin/gobernanza/permisos-forms/PermAdminDesactivarHerenciaForm';
import { PermAdminEliminarHerenciaForm } from '@/app/presentation/pages/admin/gobernanza/permisos-forms/PermAdminEliminarHerenciaForm';
import { PermListarHerenciasForm } from '@/app/presentation/pages/admin/gobernanza/permisos-forms/PermListarHerenciasForm';
import type { GobernanzaPermisosFormProps } from '@/app/services/gobernanza/support/permisos-forms/types';
import type React from 'react';
export const GOBERNANZA_PERMISOS_FORM_REGISTRY: Record<
  string,
  React.ComponentType<GobernanzaPermisosFormProps>
> = {
  PermListarHerenciasForm,
  PermAdminCrearHerenciaForm,
  PermAdminActualizarHerenciaSaForm,
  PermAdminDesactivarHerenciaForm,
  PermAdminEliminarHerenciaForm,
  // Se resuelve por la ruta actual e ignora `endpoint` y `embeddedApiForm` (igual que en el registro de reglas).
  GobernanzaFormularioPorRuta: GobernanzaFormularioPorRuta as React.ComponentType<GobernanzaPermisosFormProps>,
};
export function resolverPermisosFormComponent(
  formularioComponent?: string | null
): React.ComponentType<GobernanzaPermisosFormProps> | null {
  const key = String(formularioComponent || '').trim();
  if (!key || key === 'GobernanzaPermisosFormByEndpoint') return null;
  return GOBERNANZA_PERMISOS_FORM_REGISTRY[key] ?? null;
}