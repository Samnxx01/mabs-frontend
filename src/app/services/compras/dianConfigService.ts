/**
 * Service de configuración DIAN centralizada — §10.6 y §12.3 (pantalla 5) del diseño (`/api/dian/configuracion`).
 *
 * Distinto de `services/dianService.ts` (consulta CUFE, envío de pruebas y trazabilidad): este service maneja la
 * configuración VERSIONADA del tenant (emisor, software, certificado, resoluciones, recepción).
 * Reglas: los secretos llegan enmascarados (`********`) y se reenvían tal cual para "no cambiar"; guardar es una
 * acción contable (sin optimismo, con idempotencyKey generada aquí); los códigos `DIAN_*` se traducen en
 * `erroresComprasService`.
 * EN: Versioned DIAN configuration service (read, save new version, validate number/document, alerts, history).
 */
import { apiFetch } from '@/app/services/api';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import { armarQuery, aInputFecha, formatearFecha, formatearFechaHora } from './comprasFormato';
import { ejecutarAccionContable, traducirErrorCompras, traducirListaErrores } from './erroresComprasService';

const BASE = '/api/dian/configuracion';
const MODULO = 'Configuración DIAN';

/** Máscara que devuelve el backend en lugar de los secretos. Reenviarla significa "conservar el valor guardado". */
export const MASCARA_SECRETO = '********';

/** Tipos de documento con resolución de numeración. */
export const TIPOS_DOCUMENTO_DIAN = ['FACTURA_VENTA', 'NOTA_CREDITO', 'NOTA_DEBITO', 'DOCUMENTO_SOPORTE', 'NOTA_AJUSTE_DOCUMENTO_SOPORTE', 'POS'] as const;
export type TipoDocumentoDian = typeof TIPOS_DOCUMENTO_DIAN[number];

/** Resolución editable en el formulario. */
export interface ResolucionForm {
  tipoDocumento: TipoDocumentoDian;
  numeroResolucion: string;
  fechaResolucion: string;
  prefijo: string;
  rangoDesde: number | string;
  rangoHasta: number | string;
  vigenciaDesde: string;
  vigenciaHasta: string;
  claveTecnica: string;
  claveTecnicaConfigurada: boolean;
  secuenciaCodigo: string;
  /** CONSECUTIVO: el número DIAN es el de la secuencia; DESDE_RANGO: rangoDesde + consecutivo - 1. */
  modoNumeracion: ModoNumeracionDian;
  alertaPorcentajeRango: number | string;
  alertaDiasVencimiento: number | string;
  activa: boolean;
}

/** Cómo se arma el número DIAN de la factura desde el consecutivo de la secuencia. */
export type ModoNumeracionDian = 'CONSECUTIVO' | 'DESDE_RANGO';

/** Opciones del selector «Modo de numeración». */
export const MODOS_NUMERACION_DIAN: ReadonlyArray<{ valor: ModoNumeracionDian; etiqueta: string }> = [
  { valor: 'CONSECUTIVO', etiqueta: 'Consecutivo de la secuencia (1, 2, 3…)' },
  { valor: 'DESDE_RANGO', etiqueta: 'Desde el inicio del rango (rango desde + consecutivo − 1)' },
];

/** Modelo del formulario de configuración (listo para pintar y para enviar). */
export interface ConfigDianForm {
  version: number | null;
  vigenteDesde: string;
  ambiente: 'HABILITACION' | 'PRODUCCION';
  emisor: {
    nit: string; dv: string; razonSocial: string; tipoPersona: 'JURIDICA' | 'NATURAL'; regimen: string;
    responsabilidadesFiscales: string; direccion: string; municipioCodigo: string; ciudad: string; codigoPostal: string; correoRecepcion: string;
  };
  software: { nombre: string; softwareId: string; pin: string; pinConfigurado: boolean; testSetId: string; urlServicio: string; proveedorTecnologico: string };
  certificado: { referencia: string; vence: string; huella: string; archivo: string; clave: string; configurado: boolean };
  resoluciones: ResolucionForm[];
  recepcion: {
    validarFirma: boolean; validarNitReceptor: boolean; validarCufeCude: boolean; exigirFacturaReferenciadaEnNotas: boolean;
    bloquearNotasSiFacturaAceptada: boolean; toleranciaValores: number | string; diasMaximosAntiguedadDocumento: number | string;
  };
  versionAnexoTecnico: string;
}

/** Fila del historial de versiones. */
export interface VersionVista {
  activa?: boolean;
  emisorNit?: string;
  version: number;
  ambiente: string;
  vigenteDesdeTexto: string;
  creadaTexto: string;
  vigente: boolean;
}

/** Alerta de resolución por vencer o con rango casi agotado. */
export interface AlertaResolucion {
  clave: string;
  tipoDocumento: string;
  numeroResolucion: string;
  prefijo: string;
  mensajes: string[];
}

/** Resultado de probar un número contra la resolución. */
export interface ResultadoNumero {
  valido: boolean;
  errores: Array<{ codigo: string; mensaje: string }>;
  alertas: Array<{ codigo: string; mensaje: string }>;
}

/** Resultado de validar un XML recibido sin registrarlo. */
export interface ResultadoValidacionDocumento {
  valido: boolean;
  errores: Array<{ codigo: string; mensaje: string }>;
  datos: Record<string, unknown>;
}

/** Documento de configuración del tenant: `null` si nunca se configuró. */
export interface ConfigDianCargada {
  existe: boolean;
  form: ConfigDianForm;
}

/** Crea una resolución vacía para agregar en el formulario. */
export const crearResolucionVacia = (): ResolucionForm => ({
  tipoDocumento: 'NOTA_CREDITO', numeroResolucion: '', fechaResolucion: '', prefijo: '', rangoDesde: '', rangoHasta: '',
  vigenciaDesde: '', vigenciaHasta: '', claveTecnica: '', claveTecnicaConfigurada: false, secuenciaCodigo: '', modoNumeracion: 'CONSECUTIVO',
  alertaPorcentajeRango: 90, alertaDiasVencimiento: 30, activa: true,
});

/** Configuración vacía (tenant sin configuración previa). */
export const crearConfigVacia = (): ConfigDianForm => ({
  version: null, vigenteDesde: aInputFecha(new Date()), ambiente: 'HABILITACION',
  emisor: { nit: '', dv: '', razonSocial: '', tipoPersona: 'JURIDICA', regimen: '', responsabilidadesFiscales: '', direccion: '', municipioCodigo: '', ciudad: '', codigoPostal: '', correoRecepcion: '' },
  software: { nombre: '', softwareId: '', pin: '', pinConfigurado: false, testSetId: '', urlServicio: '', proveedorTecnologico: '' },
  certificado: { referencia: '', vence: '', huella: '', archivo: '', clave: '', configurado: false },
  resoluciones: [],
  recepcion: { validarFirma: true, validarNitReceptor: true, validarCufeCude: true, exigirFacturaReferenciadaEnNotas: true, bloquearNotasSiFacturaAceptada: false, toleranciaValores: 0, diasMaximosAntiguedadDocumento: '' },
  versionAnexoTecnico: '',
});

/** Resolución de numeración tal como la entrega la API (campos opcionales). */
export interface ResolucionDto {
  tipoDocumento?: string;
  numeroResolucion?: unknown;
  fechaResolucion?: unknown;
  prefijo?: unknown;
  rangoDesde?: number | string;
  rangoHasta?: number | string;
  vigenciaDesde?: unknown;
  vigenciaHasta?: unknown;
  claveTecnica?: unknown;
  claveTecnicaConfigurada?: unknown;
  secuenciaCodigo?: unknown;
  modoNumeracion?: unknown;
  alertaPorcentajeRango?: number | string;
  alertaDiasVencimiento?: number | string;
  activa?: unknown;
}

/** Configuración DIAN tal como la entrega la API (campos opcionales; los secretos vienen enmascarados). */
export interface ConfigDianDto {
  version?: number | null;
  vigenteDesde?: unknown;
  ambiente?: string;
  emisor?: {
    nit?: unknown; dv?: unknown; razonSocial?: unknown; tipoPersona?: string; regimen?: unknown;
    responsabilidadesFiscales?: string[]; direccion?: unknown; municipioCodigo?: unknown; ciudad?: unknown; codigoPostal?: unknown; correoRecepcion?: unknown;
  };
  software?: { nombre?: unknown; softwareId?: unknown; pin?: unknown; pinConfigurado?: unknown; testSetId?: unknown; urlServicio?: unknown; proveedorTecnologico?: unknown };
  certificado?: { referencia?: unknown; vence?: unknown; huella?: unknown; archivo?: unknown; clave?: unknown; configurado?: unknown };
  resoluciones?: ResolucionDto[];
  recepcion?: {
    validarFirma?: unknown; validarNitReceptor?: unknown; validarCufeCude?: unknown; exigirFacturaReferenciadaEnNotas?: unknown;
    bloquearNotasSiFacturaAceptada?: unknown; toleranciaValores?: number | string; diasMaximosAntiguedadDocumento?: number | string;
  };
  catalogos?: { versionAnexoTecnico?: unknown };
}

/** Mapea la respuesta del backend (secretos enmascarados) al modelo del formulario. @param d DTO crudo. */
export const mapearConfigAForm = (d: ConfigDianDto | null | undefined): ConfigDianForm => {
  const base = crearConfigVacia();
  if (!d) return base;
  return {
    version: d.version ?? null,
    vigenteDesde: aInputFecha(d.vigenteDesde) || base.vigenteDesde,
    ambiente: d.ambiente === 'PRODUCCION' ? 'PRODUCCION' : 'HABILITACION',
    emisor: {
      nit: String(d.emisor?.nit ?? ''), dv: String(d.emisor?.dv ?? ''), razonSocial: String(d.emisor?.razonSocial ?? ''),
      tipoPersona: d.emisor?.tipoPersona === 'NATURAL' ? 'NATURAL' : 'JURIDICA', regimen: String(d.emisor?.regimen ?? ''),
      responsabilidadesFiscales: (d.emisor?.responsabilidadesFiscales ?? []).join(', '), direccion: String(d.emisor?.direccion ?? ''),
      municipioCodigo: String(d.emisor?.municipioCodigo ?? ''), ciudad: String(d.emisor?.ciudad ?? ''),
      codigoPostal: String(d.emisor?.codigoPostal ?? ''), correoRecepcion: String(d.emisor?.correoRecepcion ?? ''),
    },
    software: {
      nombre: String(d.software?.nombre ?? ''), softwareId: String(d.software?.softwareId ?? ''), pin: String(d.software?.pin ?? ''), pinConfigurado: Boolean(d.software?.pinConfigurado),
      testSetId: String(d.software?.testSetId ?? ''), urlServicio: String(d.software?.urlServicio ?? ''), proveedorTecnologico: String(d.software?.proveedorTecnologico ?? ''),
    },
    certificado: {
      referencia: String(d.certificado?.referencia ?? ''), vence: aInputFecha(d.certificado?.vence), huella: String(d.certificado?.huella ?? ''),
      archivo: String(d.certificado?.archivo ?? ''), clave: String(d.certificado?.clave ?? ''), configurado: Boolean(d.certificado?.configurado),
    },
    resoluciones: (Array.isArray(d.resoluciones) ? d.resoluciones : []).map((r: ResolucionDto): ResolucionForm => ({
      tipoDocumento: r.tipoDocumento as TipoDocumentoDian, numeroResolucion: String(r.numeroResolucion ?? ''), fechaResolucion: aInputFecha(r.fechaResolucion),
      prefijo: String(r.prefijo ?? ''), rangoDesde: r.rangoDesde ?? '', rangoHasta: r.rangoHasta ?? '',
      vigenciaDesde: aInputFecha(r.vigenciaDesde), vigenciaHasta: aInputFecha(r.vigenciaHasta),
      claveTecnica: String(r.claveTecnica ?? ''), claveTecnicaConfigurada: Boolean(r.claveTecnicaConfigurada),
      secuenciaCodigo: String(r.secuenciaCodigo ?? ''), modoNumeracion: r.modoNumeracion === 'DESDE_RANGO' ? 'DESDE_RANGO' : 'CONSECUTIVO', alertaPorcentajeRango: r.alertaPorcentajeRango ?? 90,
      alertaDiasVencimiento: r.alertaDiasVencimiento ?? 30, activa: r.activa !== false,
    })),
    recepcion: {
      validarFirma: d.recepcion?.validarFirma !== false, validarNitReceptor: d.recepcion?.validarNitReceptor !== false,
      validarCufeCude: d.recepcion?.validarCufeCude !== false, exigirFacturaReferenciadaEnNotas: d.recepcion?.exigirFacturaReferenciadaEnNotas !== false,
      bloquearNotasSiFacturaAceptada: Boolean(d.recepcion?.bloquearNotasSiFacturaAceptada),
      toleranciaValores: d.recepcion?.toleranciaValores ?? 0, diasMaximosAntiguedadDocumento: d.recepcion?.diasMaximosAntiguedadDocumento ?? '',
    },
    versionAnexoTecnico: String(d.catalogos?.versionAnexoTecnico ?? ''),
  };
};

const aNumero = (v: unknown): number | null => (v === '' || v === null || v === undefined ? null : Number(v));

/** Convierte el formulario en el payload de la API (números reales, lista de responsabilidades, secretos tal cual). */
export const prepararPayloadConfig = (f: ConfigDianForm): Record<string, unknown> => ({
  vigenteDesde: f.vigenteDesde || undefined,
  ambiente: f.ambiente,
  emisor: { ...f.emisor, responsabilidadesFiscales: f.emisor.responsabilidadesFiscales.split(',').map((x) => x.trim()).filter(Boolean) },
  software: { nombre: f.software.nombre.trim(), softwareId: f.software.softwareId, pin: f.software.pin, testSetId: f.software.testSetId, urlServicio: f.software.urlServicio, proveedorTecnologico: f.software.proveedorTecnologico || null },
  certificado: { referencia: f.certificado.referencia, vence: f.certificado.vence || null, huella: f.certificado.huella, archivo: f.certificado.archivo, clave: f.certificado.clave },
  resoluciones: f.resoluciones.map((r) => ({
    tipoDocumento: r.tipoDocumento, numeroResolucion: r.numeroResolucion, fechaResolucion: r.fechaResolucion || null, prefijo: r.prefijo,
    rangoDesde: aNumero(r.rangoDesde), rangoHasta: aNumero(r.rangoHasta), vigenciaDesde: r.vigenciaDesde, vigenciaHasta: r.vigenciaHasta,
    claveTecnica: r.claveTecnica, secuenciaCodigo: r.secuenciaCodigo || null, modoNumeracion: r.modoNumeracion,
    alertaPorcentajeRango: aNumero(r.alertaPorcentajeRango), alertaDiasVencimiento: aNumero(r.alertaDiasVencimiento), activa: r.activa,
  })),
  recepcion: { ...f.recepcion, toleranciaValores: aNumero(f.recepcion.toleranciaValores) ?? 0, diasMaximosAntiguedadDocumento: aNumero(f.recepcion.diasMaximosAntiguedadDocumento) },
  catalogos: { versionAnexoTecnico: f.versionAnexoTecnico },
});

/**
 * Validación anticipada de campos obligatorios (la regla real —NIT/DV, solapes, PRODUCCION— vive en el backend).
 * @returns Lista de mensajes; vacía si se puede enviar.
 */
export function validarConfigLocal(f: ConfigDianForm): string[] {
  const e: string[] = [];
  if (!f.emisor.nit.trim() || !f.emisor.dv.trim()) e.push('El NIT y su dígito de verificación son obligatorios.');
  if (!f.emisor.razonSocial.trim()) e.push('La razón social es obligatoria.');
  if (f.ambiente === 'PRODUCCION' && !f.software.testSetId.trim()) e.push('Para PRODUCCIÓN se requiere un TestSetId aprobado.');
  f.resoluciones.forEach((r, i) => {
    if (!r.numeroResolucion.trim()) e.push(`Resolución ${i + 1}: falta el número de resolución.`);
    if (Number(r.rangoDesde) > Number(r.rangoHasta)) e.push(`Resolución ${i + 1}: el rango inicial supera al final.`);
    if (!r.vigenciaDesde || !r.vigenciaHasta) e.push(`Resolución ${i + 1}: indique la vigencia.`);
  });
  return e;
}

/**
 * Lee la configuración vigente (secretos enmascarados). Sin configuración devuelve un formulario vacío con `existe: false`.
 * Endpoint: GET /api/dian/configuracion — respuesta `{ ok, data: DianConfiguracion | null }`.
 * Errores: ErrorCompras (erroresComprasService). Hook que la usa: useDianConfig. Caché: la pone el hook (clave dian:config).
 */
export async function obtenerConfigDian(signal?: AbortSignal): Promise<ConfigDianCargada> {
  try {
    const resp = await apiFetch(BASE, { method: 'GET', signal, modulo: MODULO });
    return { existe: Boolean(resp?.data), form: mapearConfigAForm(resp?.data) };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar la configuración DIAN.');
  }
}

/**
 * Guarda una NUEVA versión de la configuración. Acción contable: sin optimismo y con idempotencyKey del service.
 * @param form Formulario completo.
 * Endpoint: POST /api/dian/configuracion — 201 `{ ok, data }`. Sin caché. Hook que la usa: useDianConfig.
 * @returns La versión guardada ya mapeada al formulario.
 * @throws ErrorCompras con los `errores[]` traducidos (NIT/DV, solape de rangos, TestSetId...).
 */
export function guardarConfigDian(form: ConfigDianForm): Promise<ConfigDianForm> {
  return ejecutarAccionContable('dian-config:guardar', async (idempotencyKey) => {
    const resp = await apiFetch(BASE, { method: 'POST', body: prepararPayloadConfig(form), headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO });
    return mapearConfigAForm(resp?.data);
  });
}

/**
 * Historial de versiones (solo lectura).
 * Endpoint: GET /api/dian/configuracion/versiones?limit= — `{ ok, total, data: [{ iud, version, vigenteDesde, ambiente, emisorNit, auditoria, hashIntegridad }] }`.
 * Errores: ErrorCompras (erroresComprasService). Hook que la usa: useDianConfig. Caché: la pone el hook (clave dian:versiones).
 * @param limit Máximo de versiones.
 */
export async function listarVersiones(limit = 50, signal?: AbortSignal): Promise<VersionVista[]> {
  try {
    const resp = await apiFetch(`${BASE}/versiones${armarQuery({ limit })}`, { method: 'GET', signal, modulo: MODULO });
    const filas: Array<{ version?: unknown; ambiente?: unknown; vigenteDesde?: unknown; createdAt?: unknown; activa?: boolean; emisorNit?: string }> = Array.isArray(resp?.data) ? resp.data : [];
    const maxVersion = filas.reduce((m, v) => Math.max(m, Number(v?.version) || 0), 0);
    return filas.map((v) => ({
      activa: v.activa !== false, emisorNit: v.emisorNit,
      version: Number(v.version), ambiente: String(v.ambiente ?? ''), vigenteDesdeTexto: formatearFecha(v.vigenteDesde),
      creadaTexto: formatearFechaHora(v.createdAt), vigente: Number(v.version) === maxVersion,
    }));
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar el historial de versiones.');
  }
}

/**
 * Alertas de resoluciones por vencer o con rango casi agotado.
 * Endpoint: GET /api/dian/configuracion/alertas — `{ ok, total, data: [{ tipoDocumento, numeroResolucion, prefijo, alertas }] }`.
 * Errores: ErrorCompras (erroresComprasService). Hook que la usa: useDianConfig. Caché: la pone el hook (clave dian:alertas).
 */
export async function listarAlertas(signal?: AbortSignal): Promise<AlertaResolucion[]> {
  try {
    const resp = await apiFetch(`${BASE}/alertas`, { method: 'GET', signal, modulo: MODULO });
    return (Array.isArray(resp?.data) ? resp.data : []).map((a: { tipoDocumento?: unknown; numeroResolucion?: unknown; prefijo?: unknown; alertas?: unknown[] }, n: number) => ({
      clave: `${n}-${a.tipoDocumento}-${a.numeroResolucion}`, tipoDocumento: String(a.tipoDocumento ?? ''), numeroResolucion: String(a.numeroResolucion ?? ''),
      prefijo: String(a.prefijo ?? ''), mensajes: (Array.isArray(a.alertas) ? a.alertas : []).map((x: unknown) => String(leerProp(x, 'mensaje') ?? x)),
    }));
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudieron cargar las alertas de resolución.');
  }
}

/**
 * Prueba un número contra la resolución de un tipo de documento.
 * Endpoint: POST /api/dian/configuracion/resoluciones/{tipoDocumento}/validar-numero — `{ ok, data: { valido, errores, alertas } }`.
 * Errores: ErrorCompras (erroresComprasService). Hook que la usa: useDianConfig. Sin caché.
 */
export async function validarNumeroResolucion(tipoDocumento: string, numero: number, fecha?: string): Promise<ResultadoNumero> {
  try {
    const resp = await apiFetch(`${BASE}/resoluciones/${encodeURIComponent(tipoDocumento)}/validar-numero`, { method: 'POST', body: { numero, fecha: fecha || undefined }, modulo: MODULO });
    return { valido: Boolean(resp?.data?.valido), errores: traducirListaErrores(resp?.data?.errores), alertas: traducirListaErrores(resp?.data?.alertas) };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo validar el número.');
  }
}

/**
 * Prueba un XML recibido SIN registrarlo (antes de importar la nota). No es contable: sin llave de idempotencia.
 * Endpoint: POST /api/dian/configuracion/validar-documento — `{ ok, data: { valido, errores, datos } }`.
 * Errores: ErrorCompras (erroresComprasService). Hook que la usa: useNotasCompra. Sin caché.
 * @param datos XML, tipo esperado y NIT del proveedor (el backend los exige).
 */
export async function validarDocumentoRecibido(datos: { xml: string; tipoEsperado: 'FACTURA' | 'NOTA_CREDITO' | 'NOTA_DEBITO' | 'NOTA' | 'DOCUMENTO_SOPORTE'; proveedorNit: string; documentoReferenciadoCufe?: string; claveTecnicaProveedor?: string }): Promise<ResultadoValidacionDocumento> {
  try {
    const resp = await apiFetch(`${BASE}/validar-documento`, { method: 'POST', body: datos, modulo: MODULO });
    return { valido: Boolean(resp?.data?.valido), errores: traducirListaErrores(resp?.data?.errores), datos: resp?.data?.datos ?? {} };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo validar el documento.');
  }
}
