/** Tipos de la respuesta de GET /api/membresia/seguridad/referidos/mi-red. */
export interface Voucher {
  _id?: string;
  iud?: string;
  montoGanado?: number;
  porcentaje?: number;
  status?: 'pendiente' | 'pagado';
  motivo?: string;
  fecha?: string;
}

export interface NodoReferido {
  usuario: { id: string; nombre?: string | null; apellido?: string | null; correo?: string | null };
  nivel: number;
  vouchersHistoricos: Voucher[];
  referidos: NodoReferido[];
}

export interface ResumenRed {
  totalReferidos: number;
  totalVouchers: number;
  totalGenerado?: number;
  totalPendiente?: number;
  totalPagado?: number;
  totalPropio?: number;
  totalBeneficiarios?: number;
}

export interface RespuestaArbol {
  resumen: ResumenRed;
  arbol: NodoReferido[];
}
