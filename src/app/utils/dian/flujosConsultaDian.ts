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

/** Tamaños de página que acepta el backend en «Mi facturación». EN: Allowed page sizes. */
export const TAMANOS_PAGINA_FACTURAS = [10, 20, 50] as const;
export type TamanoPaginaFacturas = (typeof TAMANOS_PAGINA_FACTURAS)[number];

/**
 * Parámetros de la consulta paginada de facturas (TODAS no envía tipo; sin `limite` el backend usa 50).
 * EN: Paginated query params.
 */
export const parametrosFacturas = (f: { busqueda: string; tipo: FiltroTipoFactura; page: number; limite?: number }): Record<string, string> => ({
  page: String(Math.max(1, Math.trunc(f.page) || 1)),
  ...(f.limite !== undefined && (TAMANOS_PAGINA_FACTURAS as readonly number[]).includes(f.limite) ? { limite: String(f.limite) } : {}),
  ...(f.tipo === 'TODAS' ? {} : { tipo: f.tipo }),
  ...(f.busqueda.trim() ? { busqueda: f.busqueda.trim().slice(0, 120) } : {}),
});

/** Cómo se consulta una factura en la DIAN. EN: How an invoice is queried at DIAN. */
export type ConsultaFactura = 'ZIP' | 'CUFE' | 'SIN_ENVIAR';

/**
 * Elige la consulta: con ZipKey → GetStatusZip (lo único que la DIAN responde para el set de pruebas de habilitación);
 * sin envío → no se consulta; si no, GetStatus por CUFE.
 * EN: Picks the DIAN query: ZipKey first, unsent invoices are not queried, else CUFE.
 */
export function consultaFactura(f: { cufe?: string; transmission?: { status?: string; responseMetadata?: { zipKey?: string | null } } }): ConsultaFactura {
  if (typeof f.transmission?.responseMetadata?.zipKey === 'string' && f.transmission.responseMetadata.zipKey.trim()) return 'ZIP';
  const estado = f.transmission?.status ?? 'NOT_REQUESTED';
  if (estado === 'NOT_REQUESTED' || estado === 'PENDING' || !f.cufe) return 'SIN_ENVIAR';
  return 'CUFE';
}

/** Texto del botón según la consulta. EN: Button label. */
export const ETIQUETA_CONSULTA_FACTURA: Record<ConsultaFactura, string> = {
  ZIP: 'Consultar en DIAN (ZipKey)',
  CUFE: 'Consultar en DIAN (CUFE)',
  SIN_ENVIAR: 'Sin enviar a la DIAN',
};

/**
 * Convierte la respuesta de GetStatusZip al bloque de resultado de la pestaña (el mismo que la consulta por CUFE).
 * EN: Maps the GetStatusZip reply to the tab result block.
 */
export function resultadoDesdeZip(cufe: string, r: { ok?: boolean; data?: { ok?: boolean; status?: string; errores?: string[]; raw?: unknown[] } }) {
  const primero = Array.isArray(r.data?.raw) ? (r.data?.raw[0] as Record<string, unknown> | undefined) : undefined;
  const esValida = Boolean(r.data?.ok);
  return {
    ok: Boolean(r.ok),
    cufe,
    data: {
      ok: esValida, esValida, cufe,
      codigoEstado: typeof primero?.StatusCode === 'string' ? primero.StatusCode : '',
      descripcion: r.data?.status ?? '',
      mensajeError: esValida ? null : (r.data?.errores ?? []).join('; ') || null,
    },
  };
}

/**
 * Tercero de la factura: proveedor en compras, cliente en ventas.
 * EN: Invoice counterparty (supplier for purchases, customer for sales).
 */
export function terceroFactura(f: { type?: string; customer?: { name?: string; nit?: string }; supplier?: { name?: string; nit?: string } }): { nombre: string; nit: string } {
  const t = f.type === 'PURCHASE' ? f.supplier : f.customer;
  return { nombre: t?.name || '—', nit: t?.nit || '' };
}

/** Por dónde se consultó. EN: Query channel. */
export type ViaConsulta = 'XML' | 'CUFE' | 'ZIP';

/** Vía y número de factura con que se hizo la consulta. EN: Query origin. */
export interface OrigenConsulta { via: ViaConsulta; numero?: string }

/** Texto de la vía de consulta. EN: Query channel label. */
export const ETIQUETA_VIA: Record<ViaConsulta, string> = {
  XML: 'XML pegado (CUFE extraído) · GetStatus',
  CUFE: 'CUFE · GetStatus',
  ZIP: 'ZipKey del envío · GetStatusZip',
};

/** Tono visual del resultado. EN: Result tone. */
export type TonoResultado = 'exito' | 'error' | 'aviso';

/**
 * Título, tono y explicación en lenguaje claro de una respuesta de la DIAN.
 * EN: Plain-language title, tone and explanation of a DIAN reply.
 */
export function interpretarResultadoDian(r: { esValida?: boolean; codigoEstado?: string; descripcion?: string }, via: ViaConsulta): { tono: TonoResultado; titulo: string; explicacion: string } {
  const codigo = String(r.codigoEstado ?? '').trim();
  if (r.esValida) return { tono: 'exito', titulo: 'Válida ante la DIAN', explicacion: r.descripcion || 'La DIAN procesó el documento correctamente.' };
  if (codigo === '66') {
    return {
      tono: 'aviso',
      titulo: 'La DIAN no encuentra el documento',
      explicacion: via === 'ZIP'
        ? 'La DIAN no reconoce ese ZipKey. Puede que el envío aún no se haya registrado o que pertenezca a otro ambiente.'
        : 'La DIAN no tiene un documento con ese CUFE en el ambiente consultado. En habilitación, las facturas del set de pruebas solo se consultan por ZipKey; y una factura que no se ha enviado no existe en la DIAN.',
    };
  }
  if (codigo === '99') return { tono: 'error', titulo: 'Rechazada por validaciones', explicacion: 'La DIAN encontró reglas incumplidas. Revise el detalle de errores y reconstruya la factura antes de reenviar.' };
  return { tono: 'error', titulo: 'No válida ante la DIAN', explicacion: r.descripcion || 'La DIAN no validó el documento.' };
}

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
      '«Consultar en DIAN» usa el ZipKey del envío (GetStatusZip) cuando existe: es la única consulta que la DIAN responde para el set de pruebas de habilitación. Sin ZipKey usa el CUFE (GetStatus).',
      'Una factura «Sin enviar a la DIAN» (NOT_REQUESTED) no existe en la DIAN: por eso no se consulta.',
      'La consulta no reenvía la factura. Como en la pestaña ZipKey, queda en Trazabilidad y, si la DIAN ya dio un resultado definitivo, actualiza el estado SENT a ACCEPTED o REJECTED.',
      'Para una factura de otro sistema pegue su XML abajo: se extrae el CUFE (cbc:UUID) y se consulta igual.',
      'La consulta usa el ambiente al que apunta el sistema (recuadro superior).',
    ],
  },
} as const;
