import { apiFetch } from './api';

// ── Tipos de respuesta ────────────────────────────────────────────────────────

export interface DianEstadoResponse {
  ok: boolean;
  esValida: boolean;
  cufe: string;
  codigoEstado: string;
  descripcion: string;
  mensajeError?: string | null;
  raw?: Record<string, unknown>;
}

export interface DianConsultaCufeResponse {
  ok: boolean;
  data: DianEstadoResponse;
}

export interface DianConsultaXmlResponse {
  ok: boolean;
  cufe: string;
  data: DianEstadoResponse;
}

export interface DianEnvioLineaPayload {
  id: number;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  iva: number;
}

export interface DianEnvioPruebaPayload {
  numFac: string;
  fecFac: string;
  horFac: string;
  valFac: number;
  valIva: number;
  valTot: number;
  ofe: { nit: string; nombre: string; ciudad: string; departamento: string; pais: string; direccion: string; email: string };
  adq: { nit: string; nombre: string; ciudad: string; pais: string; direccion: string; email: string };
  lineas: DianEnvioLineaPayload[];
}

export interface DianEnvioResponse {
  ok: boolean;
  data: {
    ok: boolean;
    zipKey?: string;
    statusCode?: string;
    statusDescription?: string;
    error?: string;
    rawResponse?: Record<string, unknown>;
  };
}

export interface DianZipEstadoResponse {
  ok: boolean;
  data: {
    ok: boolean;
    status: string;
    errores?: string[];
    raw?: unknown[];
  };
}

// ── Trazabilidad ─────────────────────────────────────────────────────────────

export type DianTrazabilidadTipoEvento =
  | 'ENVIO_INICIADO'
  | 'ENVIO_EXITOSO'
  | 'ENVIO_FALLIDO'
  | 'REINTENTO'
  | 'CONSULTA_ESTADO'
  | 'CONSULTA_CUFE'
  | 'ACEPTADA_DIAN'
  | 'RECHAZADA_DIAN';

export interface DianTrazabilidadEvento {
  iud: string;
  tenantId: string;
  electronicInvoiceId?: string | null;
  invoiceNumber?: string | null;
  cufe?: string | null;
  tipoEvento: DianTrazabilidadTipoEvento;
  estadoAnterior?: string | null;
  estadoNuevo?: string | null;
  zipKey?: string | null;
  mensaje?: string | null;
  rawResponse?: unknown;
  archivosDisponibles?: boolean;
  origen: 'AUTOMATIC' | 'MANUAL' | 'API';
  usuarioId?: string | null;
  /** Nombre de quien ejecutó el evento manual (auditoría: solo nombre). */
  usuarioNombre?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DianTrazabilidadListResponse {
  ok: boolean;
  total: number;
  data: DianTrazabilidadEvento[];
}

export interface DianTrazabilidadFiltros {
  tipoEvento?: string;
  desde?: string;
  hasta?: string;
  limit?: number;
  skip?: number;
}

export interface DianReenvioResponse {
  ok: boolean;
  data?: {
    iud: string;
    invoiceNumber: string;
    cufe: string;
    transmission: {
      status: string;
      requestedAt: string | null;
      attempts: number;
    };
  };
  msg?: string;
}

// ── Llamadas API ──────────────────────────────────────────────────────────────

/**
 * Quita espacios, saltos de línea y caracteres invisibles de un CUFE pegado (p. ej. un salto de línea que el navegador
 * convierte en espacio). Un espacio interno hacía que el CUFE «tuviera» 96 caracteres pero el backend lo rechazara.
 */
export const normalizarCufe = (texto: string): string => texto.replace(/[\s\u00A0\u00AD\u200B-\u200F\u2060\uFEFF]/g, '');

/** Explica por qué un CUFE no es válido (96 caracteres hexadecimales) o devuelve null si lo es. */
export const motivoCufeInvalido = (cufe: string): string | null => {
  const raro = Array.from(cufe).find((c) => !/[0-9a-fA-F]/.test(c));
  if (raro) return `El CUFE contiene un carácter no hexadecimal («${raro}», U+${raro.codePointAt(0)?.toString(16).toUpperCase().padStart(4, '0')}). Solo se admiten 0-9 y a-f.`;
  if (cufe.length !== 96) return `El CUFE debe tener exactamente 96 caracteres hexadecimales (tiene ${cufe.length}).`;
  return null;
};

/** GET /api/dian/consultar/:cufe — consulta una factura por su CUFE (GetStatus) */
export const consultarCufe = async (cufe: string): Promise<DianConsultaCufeResponse> => {
  return apiFetch(`/api/dian/consultar/${encodeURIComponent(cufe.trim())}`, {
    method: 'GET',
  });
};

/** POST /api/dian/consultar/xml — extrae el CUFE del XML y consulta DIAN */
export const consultarDesdeXml = async (xml: string): Promise<DianConsultaXmlResponse> => {
  return apiFetch('/api/dian/consultar/xml', {
    method: 'POST',
    body: { xml },
  });
};

/** Tiempo máximo de espera de un envío a la DIAN (el proxy del frontend corta a los 65 s; aquí se avisa antes). */
export const PLAZO_ENVIO_PRUEBA_MS = 60_000;

/** Campos que el backend exige para generar, firmar y enviar la factura de prueba. */
const CAMPOS_ENVIO_PRUEBA = ['numFac', 'fecFac', 'horFac', 'valFac', 'valTot', 'ofe', 'adq', 'lineas'] as const;

/**
 * Interpreta el JSON escrito en la pestaña «Enviar prueba» y valida lo mínimo que el backend exige, para explicar el
 * problema antes de gastar una petición. Devuelve el payload o el motivo por el que no sirve.
 */
export const interpretarPayloadPrueba = (texto: string): { payload: DianEnvioPruebaPayload } | { error: string } => {
  let valor: unknown;
  try {
    valor = JSON.parse(texto);
  } catch (e) {
    const detalle = e instanceof Error ? ` (${e.message})` : '';
    return { error: `El JSON del payload no es válido${detalle}. Corrígelo antes de enviar.` };
  }
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) {
    return { error: 'El payload debe ser un objeto JSON con los datos de la factura.' };
  }
  const objeto = valor as Record<string, unknown>;
  const faltantes = CAMPOS_ENVIO_PRUEBA.filter((campo) => objeto[campo] == null || objeto[campo] === '');
  if (faltantes.length) return { error: `Faltan campos obligatorios en el payload: ${faltantes.join(', ')}.` };
  if (!Array.isArray(objeto.lineas) || objeto.lineas.length === 0) {
    return { error: 'El payload debe incluir al menos una línea en «lineas».' };
  }
  return { payload: objeto as unknown as DianEnvioPruebaPayload };
};

/** Resume en una frase el resultado de un envío: lo que dijo la DIAN y, si no hay respuesta, el error. */
export const resumenEnvioPrueba = (respuesta: DianEnvioResponse): string => {
  const d = respuesta.data;
  if (d?.ok) return d.statusDescription || 'La DIAN recibió la factura de prueba.';
  return d?.error || d?.statusDescription || 'La DIAN no aceptó el envío de la factura de prueba.';
};

/** POST /api/dian/test/enviar — genera XML, firma, envía al set de pruebas DIAN (admite cancelar con `signal`). */
export const enviarFacturaPrueba = async (
  payload: DianEnvioPruebaPayload,
  { signal }: { signal?: AbortSignal } = {},
): Promise<DianEnvioResponse> => {
  return apiFetch('/api/dian/test/enviar', {
    method: 'POST',
    body: payload,
    signal,
  });
};

/** GET /api/dian/test/estado/:zipKey — consulta estado del ZIP enviado */
export const consultarEstadoZip = async (
  zipKey: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<DianZipEstadoResponse> => {
  return apiFetch(`/api/dian/test/estado/${encodeURIComponent(zipKey.trim())}`, {
    method: 'GET',
    signal,
  });
};

/** GET /api/dian/trazabilidad — historial de eventos del tenant (filtros opcionales) */
export const listarTrazabilidadTenant = async (
  filtros: DianTrazabilidadFiltros = {},
): Promise<DianTrazabilidadListResponse> => {
  const params = new URLSearchParams();
  if (filtros.tipoEvento) params.set('tipoEvento', filtros.tipoEvento);
  if (filtros.desde) params.set('desde', filtros.desde);
  if (filtros.hasta) params.set('hasta', filtros.hasta);
  if (filtros.limit) params.set('limit', String(filtros.limit));
  if (filtros.skip) params.set('skip', String(filtros.skip));
  const qs = params.toString();
  return apiFetch(`/api/dian/trazabilidad${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

/** GET /api/dian/trazabilidad/factura/:electronicInvoiceId — historial de una factura */
export const listarTrazabilidadPorFactura = async (
  electronicInvoiceId: string,
  paginacion = { limit: 100, skip: 0 },
): Promise<DianTrazabilidadListResponse> => {
  return apiFetch(`/api/dian/trazabilidad/factura/${encodeURIComponent(electronicInvoiceId.trim())}?limit=${paginacion.limit}&skip=${paginacion.skip}`, {
    method: 'GET',
  });
};

/** GET /api/dian/trazabilidad/cufe/:cufe — historial de eventos por CUFE */
export const listarTrazabilidadPorCufe = async (
  cufe: string,
  paginacion = { limit: 100, skip: 0 },
): Promise<DianTrazabilidadListResponse> => {
  return apiFetch(`/api/dian/trazabilidad/cufe/${encodeURIComponent(cufe.trim())}?limit=${paginacion.limit}&skip=${paginacion.skip}`, {
    method: 'GET',
  });
};

/**
 * POST /api/invoices/:id/transmit — solicita (re)envío a la DIAN de una factura electrónica
 * ya registrada (colección `invoiceElectronic`). Genera un evento ENVIO_INICIADO en la
 * trazabilidad y dispara la transmisión real de forma asíncrona en el backend.
 */
export const reenviarTransmisionDian = async (
  electronicInvoiceId: string,
): Promise<DianReenvioResponse> => {
  return apiFetch(`/api/invoices/${encodeURIComponent(electronicInvoiceId.trim())}/transmit`, {
    method: 'POST',
  });
};

// ── Transmisión a la DIAN por tenant ──────────────────────────────────────────

export type ModoTransmisionDian = 'MANUAL' | 'AUTOMATIC';
export type AmbienteTransmisionDian = 'HABILITACION' | 'PRODUCCION';

/** Parametrización de transmisión del tenant (qué se envía a la DIAN, cuándo y en qué ambiente). */
export interface DianTransmisionConfig {
  enabled: boolean;
  mode: ModoTransmisionDian;
  environment: AmbienteTransmisionDian;
  transmitSaleInvoices: boolean;
  transmitPurchaseInvoices: boolean;
}

/** Valores de una parametrización nueva (igual que los que crea el backend). */
export const TRANSMISION_DIAN_INICIAL: DianTransmisionConfig = {
  enabled: false, mode: 'MANUAL', environment: 'HABILITACION', transmitSaleInvoices: true, transmitPurchaseInvoices: false,
};

/** Normaliza la respuesta del backend al modelo del formulario (valores ausentes o inválidos toman el inicial). */
export const aTransmisionDian = (data: Partial<DianTransmisionConfig> | null | undefined): DianTransmisionConfig => ({
  enabled: Boolean(data?.enabled),
  mode: data?.mode === 'AUTOMATIC' ? 'AUTOMATIC' : 'MANUAL',
  environment: data?.environment === 'PRODUCCION' ? 'PRODUCCION' : 'HABILITACION',
  transmitSaleInvoices: data?.transmitSaleInvoices !== false,
  transmitPurchaseInvoices: Boolean(data?.transmitPurchaseInvoices),
});

/** GET /api/invoices/transmission/settings — parametrización de transmisión del tenant. */
export const obtenerTransmisionDian = async (): Promise<DianTransmisionConfig> => {
  const res = await apiFetch('/api/invoices/transmission/settings', { method: 'GET' });
  return aTransmisionDian(res?.data);
};

/** POST /api/invoices/transmission/settings — guarda la parametrización de transmisión del tenant. */
export const guardarTransmisionDian = async (config: DianTransmisionConfig): Promise<DianTransmisionConfig> => {
  const res = await apiFetch('/api/invoices/transmission/settings', {
    method: 'POST',
    body: {
      enabled: config.enabled,
      mode: config.mode,
      // environment no se envía: el ambiente lo define la URL DIAN global del backend.
      transmitSaleInvoices: config.transmitSaleInvoices,
      transmitPurchaseInvoices: config.transmitPurchaseInvoices,
    },
  });
  return aTransmisionDian(res?.data);
};

// ─── Entorno al que apunta la transmisión ─────────────────────────────────────

/** Entorno DIAN real: host de la URL del servicio (apisdominios) y ambiente configurado en la Configuración DIAN. */
export interface EntornoDian {
  efectivo: { ambiente: 'HABILITACION' | 'PRODUCCION' | 'DESCONOCIDO'; host: string; hostEndpoint: string; origen: 'APISDOMINIOS' | 'ENTORNO' | 'SIN_CONFIGURAR' };
  configurado: { ambiente: string; tipoAmbiente: string };
  /** Metadatos públicos del certificado de firma (nunca la llave ni la clave). */
  certificado: CertificadoDian;
  avisos: string[];
}

export type CertificadoDian =
  | { disponible: true; sujeto: string; emisor: string; autofirmado: boolean; desde: string; hasta: string; algoritmo: string; bitsLlave: number | null; huellaSha1: string }
  | { disponible: false; motivo: string };

const AMBIENTES_URL = ['HABILITACION', 'PRODUCCION'] as const;

/** Normaliza la respuesta del backend; sin datos válidos devuelve null (el indicador no se muestra). */
export const aEntornoDian = (data: Partial<EntornoDian> | null | undefined): EntornoDian | null => {
  if (!data?.efectivo) return null;
  const ambiente = AMBIENTES_URL.find((a) => a === data.efectivo?.ambiente) ?? 'DESCONOCIDO';
  const origen = data.efectivo.origen === 'APISDOMINIOS' || data.efectivo.origen === 'ENTORNO' ? data.efectivo.origen : 'SIN_CONFIGURAR';
  return {
    efectivo: { ambiente, host: String(data.efectivo.host ?? ''), hostEndpoint: String(data.efectivo.hostEndpoint ?? ''), origen },
    configurado: { ambiente: String(data.configurado?.ambiente ?? ''), tipoAmbiente: String(data.configurado?.tipoAmbiente ?? '') },
    certificado: aCertificadoDian(data.certificado),
    avisos: Array.isArray(data.avisos) ? data.avisos.map(String) : [],
  };
};

/** Texto de una línea con lo que el servidor lee del certificado (para la pantalla; no incluye secretos). */
export const resumenCertificadoDian = (c: CertificadoDian): string => {
  if (!c.disponible) return `no disponible (${c.motivo})`;
  const llave = `${c.algoritmo.toUpperCase()}${c.bitsLlave ? ` ${c.bitsLlave}` : ''}`;
  return `${c.sujeto} · emitido por ${c.emisor}${c.autofirmado ? ' (AUTOFIRMADO)' : ''} · llave ${llave} · ${c.desde} a ${c.hasta} · SHA-1 ${c.huellaSha1}`;
};

/** Normaliza los metadatos del certificado; sin datos válidos queda como no disponible. */
const aCertificadoDian = (c: unknown): CertificadoDian => {
  const o = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
  if (o.disponible !== true) return { disponible: false, motivo: String(o.motivo ?? 'sin información') };
  return {
    disponible: true, sujeto: String(o.sujeto ?? ''), emisor: String(o.emisor ?? ''), autofirmado: Boolean(o.autofirmado),
    desde: String(o.desde ?? ''), hasta: String(o.hasta ?? ''), algoritmo: String(o.algoritmo ?? ''),
    bitsLlave: typeof o.bitsLlave === 'number' ? o.bitsLlave : null, huellaSha1: String(o.huellaSha1 ?? ''),
  };
};

/** GET /api/dian/configuracion/entorno — a qué entorno de la DIAN apunta hoy la transmisión. */
export const obtenerEntornoDian = async (): Promise<EntornoDian | null> => {
  const res = await apiFetch('/api/dian/configuracion/entorno', { method: 'GET' });
  return aEntornoDian(res?.data);
};

/**
 * Avisos del entorno real más el de la selección del formulario: el «Ambiente» de la pestaña debe coincidir con el host al
 * que se envía, porque lo que decide el destino es la URL de apisdominios, no ese selector.
 */
export const avisosDeEntorno = (entorno: EntornoDian | null, ambienteSeleccionado?: AmbienteTransmisionDian): string[] => {
  if (!entorno) return [];
  const avisos = [...entorno.avisos];
  const real = entorno.efectivo.ambiente;
  if (ambienteSeleccionado && real !== 'DESCONOCIDO' && real !== ambienteSeleccionado) {
    avisos.push(`El ambiente elegido aquí (${ambienteSeleccionado}) no coincide con el host real (${real}); el envío va al host real.`);
  }
  return avisos;
};

// ─── Reintento de envíos fallidos ─────────────────────────────────────────────

/**
 * Ids (`iud`) de los eventos desde los que se ofrece «Reintentar»: el último evento de cada factura, solo si dejó la
 * transmisión en FAILED y la factura se conoce. Un fallo antiguo ya superado por un envío posterior no se reintenta.
 */
export const eventosReintentables = (eventos: readonly DianTrazabilidadEvento[]): Set<string> => {
  const ultimoPorFactura = new Map<string, DianTrazabilidadEvento>();
  for (const evento of eventos) {
    const factura = evento.electronicInvoiceId;
    if (!factura) continue;
    const actual = ultimoPorFactura.get(factura);
    if (!actual || Date.parse(evento.createdAt) > Date.parse(actual.createdAt)) ultimoPorFactura.set(factura, evento);
  }
  const ids = new Set<string>();
  for (const evento of ultimoPorFactura.values()) {
    if (String(evento.estadoNuevo || '').toUpperCase() === 'FAILED') ids.add(evento.iud);
  }
  return ids;
};

/** Descarga binaria de la API; si falla con mensaje del servidor, el error lo lleva. */
async function descargarBlobDian(url: string): Promise<Blob> {
  try {
    const response = await apiFetch<Response>(url, { method: 'GET', responseType: 'raw' });
    return await response.blob();
  } catch (error) {
    const msg = (error as { msgServidor?: string } | null)?.msgServidor;
    throw msg ? new Error(msg) : error;
  }
}

/** Descarga autenticada de los bytes conservados para un intento concreto. */
/**
 * ZIP o XML de una factura desde «Consultar desde XML» (último envío con archivos conservados).
 * Endpoint: GET /api/dian/trazabilidad/facturas/{id}/archivo/{formato}. Hook que la usa: useFacturacionDian.
 */
export async function descargarArchivoFacturaDian(facturaId: string, formato: 'xml' | 'zip'): Promise<Blob> {
  return descargarBlobDian(`/api/dian/trazabilidad/facturas/${encodeURIComponent(facturaId)}/archivo/${formato}`);
}

export async function descargarArchivoTrazabilidad(eventoId: string, formato: 'xml' | 'zip'): Promise<Blob> {
  return descargarBlobDian(`/api/dian/trazabilidad/evento/${encodeURIComponent(eventoId)}/archivo/${formato}`);
}

/**
 * PDF (representación gráfica) de una factura aceptada por la DIAN, con CUFE, QR y fecha de validación.
 * EN: Graphic representation PDF of a DIAN-accepted invoice.
 */
export async function descargarRepresentacionGraficaFactura(electronicInvoiceId: string): Promise<Blob> {
  return descargarBlobDian(`/api/invoices/${encodeURIComponent(electronicInvoiceId.trim())}/representacion-grafica`);
}

export interface FacturaDianOpcion { iud: string; invoiceNumber: string; cufe?: string; customer?: { name?: string }; transmission?: { status?: string } }
/** Opciones reales de invoiceElectronic, filtradas por el servidor. */
/** Factura propia en la lista paginada de «Consultar desde XML». */
export interface FacturaDianListado extends Omit<FacturaDianOpcion, 'transmission'> {
  type?: string; issueDate?: string; total?: number; createdAt?: string; archivosDisponibles?: boolean;
  customer?: { name?: string; nit?: string }; supplier?: { name?: string; nit?: string };
  transmission?: { status?: string; responseMetadata?: { zipKey?: string | null } };
}

/**
 * Facturación del tenant paginada (50 por página) y filtrada por tipo, para consultar sin descargar XML del portal DIAN.
 * Endpoint: GET /api/dian/trazabilidad/facturas?page=&tipo=SALE|PURCHASE&busqueda= — `{ ok, data, page, hayMas }`.
 * Hook que la usa: useFacturacionDian. Sin caché (la cancela el hook al cambiar filtro).
 * @param parametros Ya armados por `parametrosFacturas` (utils/dian/flujosConsultaDian).
 */
export function listarFacturacionDian(parametros: Record<string, string>, signal?: AbortSignal): Promise<{ ok: boolean; data: FacturaDianListado[]; page: number; hayMas: boolean }> {
  return apiFetch('/api/dian/trazabilidad/facturas?' + new URLSearchParams(parametros).toString(), { method: 'GET', signal });
}

export function buscarFacturasDian(busqueda: string, signal?: AbortSignal): Promise<{ ok: boolean; data: FacturaDianOpcion[] }> {
  return apiFetch('/api/dian/trazabilidad/facturas?busqueda=' + encodeURIComponent(busqueda), { method: 'GET', signal });
}
