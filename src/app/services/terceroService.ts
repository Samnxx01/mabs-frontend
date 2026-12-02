import { apiFetch, apiFetchPublic } from './api';
import type { DatosFacturacionInvitado } from '@/app/presentation/components/carrito/DatosFacturacionInvitadoModal';

export type TerceroFacturacion = DatosFacturacionInvitado & { iud?: string };

export type BuscarTerceroResultado = {
  data: TerceroFacturacion | null;
  tienePerfilCliente: boolean;
  edicionIdentidadBloqueada: boolean;
  /** true: el documento existe y sus datos solo se entregan tras validar el código enviado al correo. */
  requiereVerificacion?: boolean;
  correoEnmascarado?: string;
};

export type ContextoFacturacionUsuario = {
  existeTercero: boolean;
  requiereDatosFacturacion: boolean;
  datosFacturacion?: TerceroFacturacion | null;
  datosSugeridos?: Partial<TerceroFacturacion> | null;
};

export type TerceroAdmin = {
  iud?: string;
  _id?: string;
  tipoPersona: 'NATURAL' | 'JURIDICA';
  tipoDocumento: string;
  numeroDocumento: string;
  nombreCompleto: string;
  razonSocial: string;
  dv: string;
  email: string;
  telefono: string;
  direccion: string;
  ciudad: string;
  departamento: string;
  ciudadId: string;
  departamentoId: string;
  pais: string;
  estado: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type TerceroAdminDraft = Omit<TerceroAdmin, 'iud' | '_id' | 'estado' | 'createdAt' | 'updatedAt'>;

export type ListarTercerosAdminParams = {
  q?: string;
  estado?: string;
  tipoPersona?: string;
  limit?: number;
};

export type ListarTercerosAdminResultado = {
  data: TerceroAdmin[];
  total: number;
};

const terceroService = {
  async obtenerMiContextoFacturacion(): Promise<ContextoFacturacionUsuario> {
    const response = await apiFetch('/api/terceros/mi-contexto-facturacion', { method: 'GET' });
    return response?.data as ContextoFacturacionUsuario;
  },

  /** Público: no trae datos personales; indica si hay que verificar por correo. */
  async buscarPorDocumento(numeroDocumento: string): Promise<BuscarTerceroResultado> {
    const params = new URLSearchParams({ numeroDocumento });
    const response = await apiFetchPublic(`/api/terceros/buscar?${params.toString()}`, { method: 'GET' });
    return {
      data: null,
      tienePerfilCliente: Boolean(response?.tienePerfilCliente),
      edicionIdentidadBloqueada: Boolean(response?.edicionIdentidadBloqueada),
      requiereVerificacion: Boolean(response?.requiereVerificacion),
      correoEnmascarado: String(response?.correoEnmascarado || ''),
    };
  },

  /** Autenticado (administración / venta manual): datos completos sin código. */
  async buscarPorDocumentoInterno(numeroDocumento: string): Promise<BuscarTerceroResultado> {
    const params = new URLSearchParams({ numeroDocumento });
    const response = await apiFetch(`/api/terceros/buscar-interno?${params.toString()}`, { method: 'GET' });
    return {
      data: response?.encontrado ? (response.data as TerceroFacturacion) : null,
      tienePerfilCliente: Boolean(response?.tienePerfilCliente),
      edicionIdentidadBloqueada: Boolean(response?.edicionIdentidadBloqueada),
    };
  },

  async solicitarCodigoVerificacion(numeroDocumento: string): Promise<{ correoEnmascarado: string; venceEnSegundos: number }> {
    const response = await apiFetchPublic('/api/terceros/verificacion/solicitar', {
      method: 'POST',
      body: { numeroDocumento },
    });
    return {
      correoEnmascarado: String(response?.correoEnmascarado || ''),
      venceEnSegundos: Number(response?.venceEnSegundos || 600),
    };
  },

  async validarCodigoVerificacion(numeroDocumento: string, codigo: string): Promise<BuscarTerceroResultado> {
    const response = await apiFetchPublic('/api/terceros/verificacion/validar', {
      method: 'POST',
      body: { numeroDocumento, codigo },
    });
    return {
      data: response?.encontrado ? (response.data as TerceroFacturacion) : null,
      tienePerfilCliente: Boolean(response?.tienePerfilCliente),
      edicionIdentidadBloqueada: Boolean(response?.edicionIdentidadBloqueada),
    };
  },

  /** GET /api/terceros/admin?page&limit — una página de terceros con el total (filtros y búsqueda en el servidor). */
  async listarAdminPaginado({ q, estado, tipoPersona, page, limit }: ListarTercerosAdminParams & { page: number; limit: number }): Promise<ListarTercerosAdminResultado> {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (q) params.set('q', q);
    if (estado) params.set('estado', estado);
    if (tipoPersona) params.set('tipoPersona', tipoPersona);
    const response = await apiFetch(`/api/terceros/admin?${params.toString()}`, { method: 'GET' });
    return { data: (response?.data as TerceroAdmin[]) || [], total: Number(response?.total || 0) };
  },

  async listarAdmin({ q, estado, tipoPersona, limit }: ListarTercerosAdminParams): Promise<ListarTercerosAdminResultado> {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (estado) params.set('estado', estado);
    if (tipoPersona) params.set('tipoPersona', tipoPersona);
    if (limit) params.set('limit', String(limit));
    const qs = params.toString();
    const response = await apiFetch(`/api/terceros/admin${qs ? `?${qs}` : ''}`, { method: 'GET' });
    return {
      data: (response?.data as TerceroAdmin[]) || [],
      total: Number(response?.total || 0),
    };
  },

  async crearAdmin(draft: TerceroAdminDraft): Promise<TerceroAdmin> {
    const response = await apiFetch('/api/terceros/admin', { method: 'POST', body: draft });
    return response?.data as TerceroAdmin;
  },

  async actualizarAdmin(id: string, draft: TerceroAdminDraft): Promise<TerceroAdmin> {
    const response = await apiFetch(`/api/terceros/admin/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: draft,
    });
    return response?.data as TerceroAdmin;
  },

  async cambiarEstadoAdmin(id: string, nuevoEstado: boolean): Promise<TerceroAdmin> {
    const response = await apiFetch(`/api/terceros/admin/${encodeURIComponent(id)}/estado`, {
      method: 'PATCH',
      body: { estado: nuevoEstado },
    });
    return response?.data as TerceroAdmin;
  },
};

export default terceroService;
