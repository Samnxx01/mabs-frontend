/**
 * Valores puros de los flujos de consulta DIAN: estado de la clave técnica, filtro de facturación (venta/compra) y los
 * textos del botón «Ayuda» de cada flujo. Sin React, HTTP ni almacenamiento.
 * EN: Pure values for the DIAN query flows: technical-key status, invoice filter and help texts.
 */

/** Estado de la clave técnica frente a la configuración (lo decide el backend). EN: Technical-key status. */
export type EstadoClaveTecnica = 'NO_REGISTRADA' | 'SIN_CLAVE_DIAN' | 'COINCIDE' | 'PENDIENTE';

/** Texto visible de cada estado. EN: Visible text per status. */
export const ETIQUETA_ESTADO_CLAVE: Record<EstadoClaveTecnica, string> = {
  COINCIDE: 'Guardada y coincide con la DIAN',
  PENDIENTE: 'Pendiente de guardar',
  NO_REGISTRADA: 'Resolución no registrada en la configuración',
  SIN_CLAVE_DIAN: 'La DIAN no entregó clave técnica',
};

/** Estado desconocido → pendiente (el backend es la regla). EN: Unknown status falls back to pending. */
export const estadoClave = (valor: unknown): EstadoClaveTecnica => (
  valor === 'COINCIDE' || valor === 'NO_REGISTRADA' || valor === 'SIN_CLAVE_DIAN' ? valor : 'PENDIENTE'
);

/** Prefijos del negocio: DIST = factura electrónica de venta, DS = documento soporte. EN: Business prefixes. */
export const PREFIJOS_NEGOCIO: ReadonlyArray<{ prefijo: string; tipo: string; etiqueta: string }> = [
  { prefijo: 'DIST', tipo: 'FACTURA_VENTA', etiqueta: 'Factura electrónica' },
  { prefijo: 'DS', tipo: 'DOCUMENTO_SOPORTE', etiqueta: 'Documento soporte' },
];

/** Etiqueta del tipo esperado por prefijo. EN: Expected type label per prefix. */
export const etiquetaPrefijo = (prefijo: string): string => PREFIJOS_NEGOCIO.find((p) => p.prefijo === prefijo)?.etiqueta ?? 'Otro prefijo';

/** Filtro de la facturación propia. EN: Own invoices filter. */
export type FiltroTipoFactura = 'SALE' | 'PURCHASE' | 'TODAS';

/** Opciones del filtro «Tipo de factura». EN: Invoice type filter options. */
export const OPCIONES_TIPO_FACTURA: ReadonlyArray<{ valor: FiltroTipoFactura; etiqueta: string }> = [
  { valor: 'SALE', etiqueta: 'Ventas' },
  { valor: 'PURCHASE', etiqueta: 'Compras' },
  { valor: 'TODAS', etiqueta: 'Todas' },
];

/** Etiqueta del tipo de una factura guardada. EN: Saved invoice type label. */
export const etiquetaTipoFactura = (tipo: unknown): string => (tipo === 'SALE' ? 'Venta' : tipo === 'PURCHASE' ? 'Compra' : '—');

/** Parámetros de la consulta paginada de facturas (TODAS no envía tipo). EN: Paginated query params. */
export const parametrosFacturas = (f: { busqueda: string; tipo: FiltroTipoFactura; page: number }): Record<string, string> => ({
  page: String(Math.max(1, Math.trunc(f.page) || 1)),
  ...(f.tipo === 'TODAS' ? {} : { tipo: f.tipo }),
  ...(f.busqueda.trim() ? { busqueda: f.busqueda.trim().slice(0, 120) } : {}),
});

/** Ayuda de cada flujo (botón «Ayuda»). EN: Help content per flow. */
export const AYUDA_FLUJOS_DIAN = {
  resoluciones: {
    titulo: 'Consultar resoluciones DIAN',
    descripcion: 'Trae de la DIAN (GetNumberingRange) las resoluciones de numeración autorizadas para su software y permite importarlas.',
    pasos: [
      'Elija el ambiente: Producción (vpfe.dian.gov.co) o QA/habilitación (vpfe-hab.dian.gov.co).',
      'Se usa solo la Configuración DIAN activa: NIT del emisor sin DV, NIT del proveedor tecnológico (o el del emisor si el software es propio), Software ID y el certificado .p12 para la firma.',
      'Marque las resoluciones a importar y elija su tipo de documento (la DIAN no lo informa).',
      'Las ya registradas aparecen como «Ya registrada» y no se duplican.',
      'Solo se importa si el ambiente elegido es el de la configuración activa: habilitación y producción no se mezclan.',
      'Las importadas quedan inactivas y sin secuencia: actívelas y enlace su secuencia antes de emitir. Los consecutivos usados no cambian.',
      'La clave técnica no se muestra: el servidor la toma de la DIAN y la guarda cifrada.',
    ],
  },
  claveTecnica: {
    titulo: 'Consultar clave técnica DIAN',
    descripcion: 'Consulta en producción la clave técnica (TechnicalKey) de los prefijos DIST (factura electrónica) y DS (documento soporte) y la guarda en la resolución ya registrada.',
    pasos: [
      'Consulta siempre el servicio de producción de la DIAN con la Configuración DIAN activa y su certificado.',
      'Por cada resolución DIST o DS indica si la clave ya está guardada y coincide, si falta guardarla o si la resolución no está registrada.',
      '«Guardar clave técnica» vuelve a consultar la DIAN y guarda la clave cifrada en esa resolución; no cambia rangos, vigencias ni secuencias.',
      'Solo se guarda con la configuración activa en Producción: en habilitación la factura usa la clave de pruebas.',
      'Si la resolución no está registrada, impórtela primero con «Consultar resoluciones DIAN».',
      'La clave nunca se muestra ni queda en los registros del servidor.',
    ],
  },
  facturacion: {
    titulo: 'Consultar desde XML',
    descripcion: 'Lista la facturación ya emitida o recibida en el sistema para consultar su estado en la DIAN sin descargar el XML del portal.',
    pasos: [
      'Filtre por Ventas, Compras o Todas y busque por número, CUFE o cliente.',
      'Se muestran 50 por página, de la más reciente a la más antigua; «Cargar más» trae la siguiente página.',
      '«Consultar en DIAN» pregunta el estado de la factura con su CUFE (GetStatus). Es solo lectura: no reenvía ni modifica la factura.',
      'Para una factura de otro sistema pegue su XML abajo: se extrae el CUFE (cbc:UUID) y se consulta igual.',
      'La consulta usa el ambiente al que apunta el sistema (recuadro superior).',
    ],
  },
} as const;
