/**
 * Tipos del módulo de permisos por sub-acción.
 *
 * Una sub-acción es una API concreta (path + verbo) que el frontend consume y que el backend descubre
 * automáticamente. Aquí se parametriza, por rol, cuáles APIs quedan bloqueadas. Las reglas solo RESTRINGEN
 * dentro de lo que el rol ya tiene permitido: nunca conceden permisos nuevos.
 */

/** Colección de roles a la que pertenece un rol (coincide con `auth.rol.fuente` del JWT). */
export type FuenteRol = 'roles' | 'rolesGlobales' | 'rolesCorporativos';

/** Verbos HTTP que pueden bloquearse. */
export type MetodoHttp = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Estado de una sub-acción para el rol elegido:
 * - `HEREDADA`: se permite según el comportamiento actual (por vista y verbo).
 * - `BLOQUEADA`: hay una regla activa que la bloquea.
 * - `SIN_ACCION_EN_ROL`: el rol no tiene la acción del verbo, así que el motor ya la deniega.
 */
export type EstadoSubaccion = 'HEREDADA' | 'BLOQUEADA' | 'SIN_ACCION_EN_ROL';

/** Rol que se puede elegir para parametrizar. `ambito` es su tenant (hay muchos roles con el mismo nombre). */
export interface RolParametrizable {
  id: string;
  nombre: string;
  fuente: FuenteRol;
  ambito: string | null;
  codigo?: string | null;
  estado?: boolean;
  tenantSuperAdmin?: string | null;
  tenantGlobal?: string | null;
  tenantCorporativo?: string | null;
  rolPadre?: string | null;
  tipoAlcance?: string | null;
  nivel?: number | null;
  modoAutorizacion?: string | null;
  marcoPermisosAfiliadoId?: string | null;
  heredarPermisos?: boolean;
  acciones?: string[];
}

/** Una API (sub-acción) dentro de un formulario, con su estado para el rol. */
export interface RelacionesApi {
  techo: 'DENTRO_TECHO' | 'FUERA_TECHO' | 'SIN_TECHO_PARAMETRIZADO' | 'SIN_VINCULO_API' | 'NO_APLICA';
  herencias: Array<{ id: string; origen: string; usuarioId: string | null }>;
  marcoId: string | null;
  herenciaClienteId: string | null;
  validacionAcceso: 'REQUIERE_CONTEXTO_USUARIO';
}
export interface SubaccionApi {
  relaciones?: RelacionesApi;
  apiConsumoId: string;
  method: MetodoHttp;
  path: string;
  etiqueta: string | null;
  totalConsumos: number;
  ultimoConsumo: string | null;
  estado: EstadoSubaccion;
  reglaId: string | null;
  motivo: string | null;
}

/** Formulario de `rutaSeguridad` con las APIs que consume. */
export interface FormularioSubacciones {
  rutaId: string;
  name: string | null;
  path: string | null;
  component: string | null;
  apis: SubaccionApi[];
}

/** Matriz completa de sub-acciones de un rol. */
export interface MatrizSubacciones {
  rol: { id: string; nombre: string | null; fuente: FuenteRol };
  /** `false` si el motor aún no aplica las reglas (bandera `SUBACCIONES_ROL_ACTIVO` apagada en el servidor). */
  activoEnMotor: boolean;
  relaciones?: { aviso: string; marcoId: string | null; herenciaClienteId: string | null; herencias: Array<{ id: string; origen: string; usuarioId: string | null }> };
  formularios: FormularioSubacciones[];
  /** APIs descubiertas que aún no están vinculadas a un formulario: no se pueden clasificar por vista. */
  sinFormulario: SubaccionApi[];
  totales: { apis: number; bloqueadas: number; sinAccionEnRol: number };
}

/** Datos que identifican una API para bloquearla o desbloquearla. */
export interface ClaveSubaccion {
  fuente: FuenteRol;
  path: string;
  method: MetodoHttp;
}

/** Filtro por estado en la pantalla. */
export type FiltroEstadoSubaccion = 'TODAS' | 'CON_HERENCIA' | 'DENTRO_TECHO' | 'FUERA_TECHO' | EstadoSubaccion;
