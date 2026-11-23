import { type AuditoriaCrudPagina } from '@/app/services/auditoriaCrudService';

/** Tipos, constantes y utilidades de AuditoriaCrudModal, separados del componente y de su hook. */
export const VACIA: AuditoriaCrudPagina = { registros: [], total: 0, pagina: 1, limite: 10, totalPaginas: 1 };


export const nombreActor = (registro?: AuditoriaCrudPagina['registros'][number] | null): string =>
  registro?.usuarioCorreo || registro?.usuarioId?.correo || registro?.usuarioId?.email || registro?.usuarioId?.nombre || registro?.usuarioId?.nombreUsuario || 'Usuario autenticado';


/** Props del modal de auditoría de una entidad CRUD. */
export type AuditoriaCrudModalProps = {
  open: boolean; onOpenChange: (open: boolean) => void; entidad: string; entidadId?: string; titulo?: string;
  /** Recurso del canal en vivo cuyo cambio recarga el historial abierto. */
  recursoEnVivo?: string;
};
