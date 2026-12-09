/** Contratos compartidos del dominio; sin dependencias de presentacion ni efectos de runtime. */
export type DocumentoSoporteTipoConfig = {
  id: string;
  codigo: string; // ej. RECEPCION_OC
  nombre?: string | null;
  descripcion?: string | null;
  dominioSecuencia?: 'VENTA' | 'INVENTARIO' | null;
  prefijo: string; // ej. REC
  padding: number; // digitos de la secuencia, ej. 6 => REC-000001
  siguiente: number; // emisiones completadas; próximo = siguiente + 1 (0 → 000001)
  secuencia?: number; // último consecutivo emitido (espejo en TIPO_CONFIG)
  proximoConsecutivo?: number;
  maxRegistrosSecuencia?: number | null;
  tipoSecuencia?: string | null;
  clasificacionEmisionId?: number | string | null;
  tipoLimiteRegistros?: 'CON_LIMITE' | 'SIN_LIMITE' | null;
  historialLimiteRegistros?: Array<{
    maxRegistrosAnterior?: number | null;
    maxRegistrosNuevo: number;
    totalEmitidos?: number;
    tipoLimiteRegistros?: 'CON_LIMITE' | 'SIN_LIMITE';
    codigoConfig?: string | null;
    prefijo?: string | null;
    padding?: number;
    siguiente?: number;
    registradoEn?: string;
  }>;
  limiteAlcanzado?: boolean;
  facturacionSoporteDocumentoId?: string;
  billingSecuencialId?: string | null;
  activo: boolean;
  /** Solo aplica a PRODUCTOS_CONTADOR: si el contador se autocorrige contra productos en cada alta. */
  sincronizacionAutomatica?: boolean;
  totalRecepciones?: number;
  puedeReiniciarSecuencia?: boolean;
};
