import { apiFetch } from '@/app/services/api';

export type AccionAuditoria = 'CREAR' | 'MODIFICAR' | 'DESACTIVAR' | 'REACTIVAR' | 'ELIMINAR' | 'CONSULTAR';
export interface AuditoriaCrudRegistro {
  _id: string;
  entidad: string;
  entidadId: string;
  accion: AccionAuditoria;
  usuarioCorreo?: string;
  usuarioId?: { nombre?: string; nombreUsuario?: string; nombre_cliente?: string; correo?: string; email?: string };
  anterior?: Record<string, unknown> | null;
  nuevo?: Record<string, unknown> | null;
  createdAt: string;
}
export interface AuditoriaCrudPagina {
  registros: AuditoriaCrudRegistro[];
  total: number;
  pagina: number;
  limite: number;
  totalPaginas: number;
  resumen?: { creacion: AuditoriaCrudRegistro | null; ultima: AuditoriaCrudRegistro | null };
}
export interface AuditoriaCatalogoBoton { accionId: string; id?: string; titulo: string; method: string; path?: string; asociado: boolean }
export interface AuditoriaCatalogoFormulario {
  configId: string; slug: string; nombre: string; formularioComponent: string; endpointId: string; asociado: boolean;
  botones: AuditoriaCatalogoBoton[];
}
export interface AuditoriaCatalogoVista {
  rutaId: string; nombre: string; path: string; asociadoGobernanza: boolean;
  formularios: AuditoriaCatalogoFormulario[]; botonesRuta: AuditoriaCatalogoBoton[];
}
export interface AuditoriaCatalogo {
  vistas: AuditoriaCatalogoVista[];
  configsSinRuta: Array<{ configId: string; slug: string; nombre: string; rutaId: string }>;
  entidadesAuditoria: Array<{ _id: string; total: number; ultimaAccion: string; ultimaFecha: string; ultimoRegistroId: string }>;
}

const auditoriaCrudService = {
  async catalogoFormularios(): Promise<AuditoriaCatalogo> {
    const respuesta = await apiFetch('/api/inventario/auditorias/crud/catalogo-formularios', { method: 'GET' });
    return respuesta.data as AuditoriaCatalogo;
  },
  async listarPorFormulario(filtros: { pagina?: number; limite?: number; accion?: string; entidad?: string } = {}): Promise<AuditoriaCrudPagina> {
    const params = new URLSearchParams();
    Object.entries(filtros).forEach(([clave, valor]) => { if (valor !== undefined && valor !== '') params.set(clave, String(valor)); });
    const respuesta = await apiFetch(`/api/inventario/auditorias/crud?${params.toString()}`, { method: 'GET' });
    return respuesta.data as AuditoriaCrudPagina;
  },
  async listar(entidad: string, entidadId: string, filtros: { pagina?: number; limite?: number; accion?: string; desde?: string; hasta?: string } = {}): Promise<AuditoriaCrudPagina> {
    const params = new URLSearchParams();
    Object.entries(filtros).forEach(([clave, valor]) => { if (valor !== undefined && valor !== '') params.set(clave, String(valor)); });
    const query = params.toString();
    const respuesta = await apiFetch(`/api/inventario/auditorias/crud/${encodeURIComponent(entidad)}/${encodeURIComponent(entidadId)}${query ? `?${query}` : ''}`, { method: 'GET' });
    return respuesta.data as AuditoriaCrudPagina;
  },
};

export default auditoriaCrudService;
