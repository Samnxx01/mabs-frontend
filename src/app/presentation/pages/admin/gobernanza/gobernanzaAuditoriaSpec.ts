import type { EndpointSpec } from './parametrosGobernanzaTypes';
import type { AuditoriaFormSpec } from './AuditoriaFormSlot';

export function getGobernanzaAuditoriaSpec(ep: EndpointSpec, getField: (endpointId: string, campo: string) => string): AuditoriaFormSpec | null {
  const valor = (...campos: string[]) => campos.map((campo) => getField(ep.id, campo).trim()).find(Boolean);
  // Estos formularios autonomos publican su seleccion mediante AuditoriaFormPortal.
  if (['tenant-crear-global-reglas', 'tenant-actualizar-global-reglas', 'tenant-desactivar-global-reglas', 'tenant-eliminar-global-reglas'].includes(ep.id)) return null;
  if (ep.id.includes('reglas')) return { entidad: 'REGLA_JERARQUIA', entidadId: valor('x-regla-id'), titulo: 'Auditoria de reglas' };
  if (ep.id.startsWith('perm-')) return { entidad: 'HERENCIA_PERMISOS', entidadId: valor('herenciaAsociada', 'x-herencia-id', 'id'), titulo: 'Auditoria de herencias' };
  if (ep.id.startsWith('tenant-')) {
    const esSa = ep.id.includes('superadmin') || ep.id === 'tenant-listar-libres';
    return { entidad: esSa ? 'TENANT_SUPERADMIN' : 'TENANT_GLOBAL', entidadId: valor('id'), titulo: 'Auditoria del tenant' };
  }
  if (ep.id.startsWith('corp-') && ep.id.includes('tenant')) return { entidad: 'TENANT_CORPORATIVO', entidadId: valor('id') };
  if (ep.id.startsWith('corp-') && ep.id.includes('herencia')) return { entidad: 'HERENCIA_CORPORATIVA', entidadId: valor('id') };
  if (ep.id.startsWith('corp-') && ep.id.includes('catalogo')) return { entidad: 'CATALOGO_CORPORATIVO', entidadId: valor('id') };
  if (ep.id.startsWith('corp-') && ep.id.includes('nvl')) return { entidad: 'NIVEL_CORPORATIVO', entidadId: valor('id') };
  if (ep.id.startsWith('corp-') && ep.id.includes('parametrizacion')) return { entidad: 'ALCANCE_MULTINIVEL', entidadId: valor('id') };
  if (ep.id.startsWith('corp-') && ep.id.includes('rol')) return { entidad: 'ROL_CORPORATIVO', entidadId: valor('id') };
  return null;
}
