import { apiFetch } from '@/app/services/api';

/** Código parametrizado de la Lista 15A DIAN (ej. 10, 48, 49). */
export type MedioPagoDian = string;
export type ModoBancosMetodoPago = 'NINGUNO' | 'UNICO' | 'MULTIPLE';

export interface MetodoPagoCatalogo {
  puedeEditar?: boolean;
  iud?: string;
  _id?: string;
  tenantId?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  /** Código DIAN (Lista 15A) al que mapea este método al facturar electrónicamente. */
  medioPagoDian: MedioPagoDian;
  orden: number;
  estado: boolean;
  esSistema?: boolean;
  esPse?: boolean;
  bancosPse?: string[];
  modoBancos?: ModoBancosMetodoPago;
  bancosAsociados?: string[];
  metodoPagoId?: string | { iud?: string; _id?: string; codigo?: string; nombreMetodoPago?: string };
  auditoriaResumen?: { ultimaAccion?: string; usuarioCorreo?: string; fecha?: string; usuarioId?: { correo?: string; email?: string; nombreUsuario?: string; nombre_cliente?: string } };
}
/** Flujos de checkout donde se ofrece un método de pago. */
export type UsoMetodoPago = 'MEMBRESIA' | 'PRODUCTOS';

export interface MetodoPagoPadre {
  /** Ausente en datos anteriores: equivale a ambos usos. */
  aplicaA?: UsoMetodoPago[];
  tenantId?: string;
  tenantIds?: string[];
  puedeEditar?: boolean;
  iud?: string;
  _id?: string;
  codigo: string;
  nombreMetodoPago: string;
  catalogoMetodoCodigo?: string;
  pasarelaPago?: string;
  descripcion?: string;
  estado: boolean;
  auditoriaResumen?: { ultimaAccion?: string; usuarioCorreo?: string; fecha?: string; usuarioId?: { nombreUsuario?: string; nombre_cliente?: string; correo?: string; email?: string } };
}

type ApiResponsePayload<T> = { ok?: boolean; data?: T; msg?: string; total?: number };
export type MetodoPagoApiResult<T> = { data: T; msg?: string };

/** Headers de auth para el checkout público de membresía (guest sin sesión admin). */
const headersReferido = (token?: string): { referidos: string; Authorization: string } | undefined =>
  token?.trim() ? { referidos: token, Authorization: `Bearer ${token}` } : undefined;

const metodoPagoService = {
  async obtenerAlcanceGeneral(): Promise<{ tenantIds: string[] }> {
    const resp = await apiFetch('/api/inventario/config/metodos-pago/alcance/general', { method: 'GET' });
    return resp.data;
  },
  async guardarAlcanceGeneral(tenantIds: string[]): Promise<void> {
    await apiFetch('/api/inventario/config/metodos-pago/alcance/general', { method: 'PUT', body: { tenantIds } });
  },
  /** @param tokenReferido - requerido en el checkout público de membresía; el admin logueado no lo necesita. */
  async listarActivos(tokenReferido?: string): Promise<MetodoPagoCatalogo[]> {
    const resp = await apiFetch('/api/inventario/config/metodos-pago', {
      method: 'GET',
      headers: headersReferido(tokenReferido),
    });
    return (resp?.data ?? []) as MetodoPagoCatalogo[];
  },

  async listarAdmin(metodoPagoId?: string): Promise<MetodoPagoCatalogo[]> {
    const query = metodoPagoId ? `?metodoPagoId=${encodeURIComponent(metodoPagoId)}` : '';
    const resp = await apiFetch(`/api/inventario/config/metodos-pago/admin${query}`, { method: 'GET' });
    return (resp?.data ?? []) as MetodoPagoCatalogo[];
  },

  async crear(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
    medioPagoDian?: MedioPagoDian;
    metodoPagoId?: string;
    orden?: number;
    estado?: boolean;
    esPse?: boolean;
    bancosPse?: string[];
    modoBancos?: ModoBancosMetodoPago;
    bancosAsociados?: string[];
  }): Promise<MetodoPagoApiResult<MetodoPagoCatalogo>> {
    const resp = await apiFetch('/api/inventario/config/metodos-pago', {
      method: 'POST',
      body: payload,
    }) as ApiResponsePayload<MetodoPagoCatalogo>;
    return { data: resp.data as MetodoPagoCatalogo, msg: resp.msg };
  },

  /** @param tokenReferido - requerido en el checkout público de membresía; el admin logueado no lo necesita. */
  async listarPadres(tokenReferido?: string): Promise<MetodoPagoPadre[]> {
    const resp = await apiFetch('/api/inventario/config/metodos-pago/padres', {
      method: 'GET',
      headers: headersReferido(tokenReferido),
    });
    return (resp?.data ?? []) as MetodoPagoPadre[];
  },

  /**
   * Checkout público de membresía (guest sin sesión admin, autenticado con token de
   * referido) o admin logueado. Endpoint dedicado bajo el namespace de membresía, separado
   * del panel admin (`/inventario/config/metodos-pago/padres`), que acepta ambos tipos de
   * token.
   * @param tokenReferido - requerido en el checkout público; el admin logueado no lo necesita.
   * Endpoint: GET /api/membresia/seguridad/listar/metodos-pago/referido
   * Respuesta: data[] de metodos
   * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
   * Usado por: contenido del paso de pago y checkout
   */
  async listarPadresReferido(tokenReferido?: string): Promise<MetodoPagoPadre[]> {
    const resp = await apiFetch('/api/membresia/seguridad/listar/metodos-pago/referido', {
      method: 'GET',
      useAuth: !tokenReferido,
      headers: headersReferido(tokenReferido),
    });
    return (resp?.data ?? []) as MetodoPagoPadre[];
  },

  async crearPadre(payload: {
    codigo?: string;
    nombreMetodoPago: string;
    catalogoMetodoCodigo: string;
    pasarelaPago: string;
    descripcion?: string;
    aplicaA?: UsoMetodoPago[];
    estado?: boolean;
  }): Promise<MetodoPagoApiResult<MetodoPagoPadre>> {
    const resp = await apiFetch('/api/inventario/config/metodos-pago/padres', {
      method: 'POST',
      body: payload,
    }) as ApiResponsePayload<MetodoPagoPadre>;
    return { data: resp.data as MetodoPagoPadre, msg: resp.msg };
  },

  async actualizarPadre(
    id: string,
    payload: { tenantIds?: string[]; nombreMetodoPago?: string; descripcion?: string; aplicaA?: UsoMetodoPago[]; catalogoMetodoCodigo?: string; pasarelaPago?: string; estado?: boolean }
  ): Promise<MetodoPagoApiResult<MetodoPagoPadre>> {
    const resp = await apiFetch(`/api/inventario/config/metodos-pago/padres/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<MetodoPagoPadre>;
    return { data: resp.data as MetodoPagoPadre, msg: resp.msg };
  },

  async eliminarPadre(id: string): Promise<MetodoPagoApiResult<MetodoPagoPadre>> {
    const resp = await apiFetch(`/api/inventario/config/metodos-pago/padres/${encodeURIComponent(id)}`, { method: 'DELETE' }) as ApiResponsePayload<MetodoPagoPadre>;
    return { data: resp.data as MetodoPagoPadre, msg: resp.msg };
  },

  async actualizar(
    codigo: string,
    payload: { nombre?: string; descripcion?: string; medioPagoDian?: MedioPagoDian; orden?: number; estado?: boolean; esPse?: boolean; bancosPse?: string[]; modoBancos?: ModoBancosMetodoPago; bancosAsociados?: string[] }
  ): Promise<MetodoPagoApiResult<MetodoPagoCatalogo>> {
    const resp = await apiFetch(`/api/inventario/config/metodos-pago/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<MetodoPagoCatalogo>;
    return { data: resp.data as MetodoPagoCatalogo, msg: resp.msg };
  },

  async eliminar(codigo: string): Promise<MetodoPagoApiResult<{ codigo: string }>> {
    const resp = await apiFetch(`/api/inventario/config/metodos-pago/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    }) as ApiResponsePayload<{ codigo: string }>;
    return { data: resp.data as { codigo: string }, msg: resp.msg };
  },
};

export default metodoPagoService;
