export interface Voucher {
  _id?: string;
  iud?: string;
  montoGanado?: number;
  porcentaje?: number;
  status?: 'pendiente' | 'pagado';
  motivo?: string;
  fecha?: string;
  commissionLevel?: { NombreLevel?: string; GeneracionLevel?: number; porcentaje?: number } | string | null;
  usuarioId?: { correo?: string; nombre_cliente?: string; nombre?: string } | string;
}

export interface RenovacionReferido {
  referencia: string; plan: string; valor: number; moneda: string;
  fechaPago: string | null; vencimientoAnterior: string | null; nuevoVencimiento: string | null;
  comisiones: { beneficiario: string; nivel: number | null; porcentaje: number | null; monto: number; status: string }[];
}

export interface NodoReferido {
  usuario: { id: string; nombre?: string | null; apellido?: string | null; correo?: string | null };
  nivel: number;
  padreReferidor?: { id: string; nombre?: string | null; correo?: string | null } | null;
  origenHistorico?: boolean;
  comisionesCompra?: ResumenComisionesRed;
  comisionesRama?: ResumenComisionesRed;
  ganadoComoReferidor?: number;
  vouchersHistoricos: Voucher[];
  renovaciones?: RenovacionReferido[];
  referidos: NodoReferido[];
}

export interface ResumenComisionesRed {
  totalReferidos?: number; totalVouchers?: number;
  totalGenerado?: number; totalPendiente?: number; totalPagado?: number; totalPropio?: number;
  beneficiarios?: Array<{ usuarioId: string; correo?: string | null; totalGenerado: number; totalPendiente: number; totalPagado: number }>;
}
/** Comisión de la red en formato plano, para el detalle por usuario. */
export interface ComisionRed {
  id: string;
  beneficiarioId: string;
  referido: string | null;
  concepto: 'producto' | 'membresia';
  generacion: number | null;
  porcentaje: number | null;
  base: number;
  monto: number;
  status: 'pendiente' | 'pagado';
  fecha: string | null;
}

export interface RespuestaArbol {
  comisiones?: ComisionRed[];
  paginacion?: { pagina: number; limite: number; total: number; paginas: number };
  referidor?: { nombre: string; correo: string } | null;
  resumen: ResumenComisionesRed;
  arbol: NodoReferido[];
}

