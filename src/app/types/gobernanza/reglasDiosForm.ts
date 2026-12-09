/** Estados y confirmaciones de las operaciones de reglas DIOS. Sin dependencias de presentacion. */
export type Fase = 'idle' | 'loading' | 'error';
export type AccionRegla = 'desactivar' | 'eliminar';
export interface ActivarConfirm { reglaId: string; tenantId: string; }
