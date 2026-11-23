import type {
  ActorScope,
  EmpleadoGlobal,
  ParametrizacionEmpleadoTipo,
} from '@/app/services/empleadoGlobalService';

/**
 * Tipos, constantes y funciones puras de la pantalla Config Corporativo (empleados).
 * No dependen de React ni de HTTP; la lógica de estado vive en `useConfigCorporativo`.
 */
export type EmpleadoFormState = {
  nombre: string;
  apellido: string;
  correo: string;
  password: string;
  cc: string;
  telefono: string;
  direccion: string;
  rh: string;
  fecha_nacimiento: string;
  tenantGlobalId: string;
  tenantCorporativoId: string;
  rolCorporativoId: string;
  cargo: string;
  tipoEmpleado: string;
  estadoLaboral: string;
};

export const EMPTY_FORM: EmpleadoFormState = {
  nombre: '',
  apellido: '',
  correo: '',
  password: '',
  cc: '',
  telefono: '',
  direccion: '',
  rh: 'O+',
  fecha_nacimiento: '',
  tenantGlobalId: '',
  tenantCorporativoId: '',
  rolCorporativoId: '',
  cargo: '',
  tipoEmpleado: 'INTERNO',
  estadoLaboral: 'ACTIVO',
};

export const RH_OPTIONS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
export const TIPO_EMPLEADO_OPTIONS = ['INTERNO', 'EXTERNO', 'TEMPORAL', 'CONTRATISTA'];
export const ESTADO_LABORAL_OPTIONS = ['ACTIVO', 'INACTIVO', 'SUSPENDIDO', 'VACACIONES'];
export const PARAM_TIPOS: Array<{ value: ParametrizacionEmpleadoTipo; label: string }> = [
  { value: 'RH', label: 'RH' },
  { value: 'TIPO_EMPLEADO', label: 'Tipo de empleado' },
  { value: 'ESTADO_LABORAL', label: 'Estado laboral' },
];

export const formatActorBadge = (actor: ActorScope | null) => {
  if (!actor) return null;
  if (actor.tenantSuperAdminId) return { label: 'tenantSuperAdmin', className: 'border-info/20 bg-info/10 text-info' };
  if (actor.tenantGlobalId) return { label: 'tenantGlobal', className: 'border-info/20 bg-info/10 text-info' };
  return { label: actor.rol || 'sin scope', className: 'border-border bg-muted/40 text-foreground' };
};

export const resolveCorporativoName = (value: EmpleadoGlobal['tenantCorporativoId']) => {
  if (!value) return '-';
  if (typeof value === 'string') return value;
  return value.coporativo || value._id || '-';
};

export const resolveRolName = (value: EmpleadoGlobal['rolCorporativoId']) => {
  if (!value) return '-';
  if (typeof value === 'string') return value;
  return value.rol || value._id || '-';
};
