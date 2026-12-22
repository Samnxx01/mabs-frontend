export type EstadoCobro = 'SOLICITADO' | 'PAGADO' | 'RECHAZADO';
export type CobroComision = {
  id: string; estado: EstadoCobro; monto: number; fecha: string;
  resueltoEn: string | null; referenciaPago: string | null; motivoRechazo: string | null;
};
export type MotivoSinCobro = 'DESHABILITADO' | 'EN_REVISION' | 'MONTO_INSUFICIENTE' | 'SIN_PERFIL' | 'SIN_CUENTA';
/** Montos en pesos. `disponible` no incluye lo pagado ni lo reservado por un cobro en revisión. */
export type ResumenCobro = {
  habilitado: boolean; montoMinimo: number | null; disponible: number; puedeCobrar: boolean; motivo: MotivoSinCobro | null; faltante: number;
  cuenta: { banco: string; tipoCuenta: string | null; numero: string } | null; cobros: CobroComision[];
};

export type ParametroCobro = { activo: boolean; montoMinimo: number };
export type CobroRecibido = CobroComision & {
  correo: string; comisiones: number;
  cuenta: { banco: string; tipoCuenta: string | null; numeroCuenta: string; titular: string; tipoDocumento: string | null; numeroDocumento: string };
};
export type ListaCobros = {
  parametro: ParametroCobro | null; estado: EstadoCobro; pendientes: number; total: number; pagina: number; paginas: number; filas: CobroRecibido[];
};
