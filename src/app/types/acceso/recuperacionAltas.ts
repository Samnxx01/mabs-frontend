/** Estados administrativos sin datos personales, credenciales ni payload del proveedor. */
export type EstadoRecuperacionAlta = 'pendiente' | 'procesando' | 'completado' | 'obsoleto' | 'revision' | 'agotado';
export interface TareaRecuperacionAlta {
  id: string;
  tipo: 'configuracion' | 'verificacion';
  estado: EstadoRecuperacionAlta;
  intentos: number;
  motivo: string | null;
  disponibleDesde?: string;
  updatedAt?: string;
  reintentable: boolean;
  conciliable?: boolean;
}
export interface ListaRecuperacionesAlta { tareas: TareaRecuperacionAlta[]; limite: number; siguiente: string | null }
