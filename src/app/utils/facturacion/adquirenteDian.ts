/**
 * Reglas puras de «Consultar adquirente DIAN» (GetAcquirer) en el formulario de facturación: tipos de documento de la
 * guía DIAN, equivalencia con el catálogo de tipos de documento del sistema, borrador del tercero con los datos de la
 * DIAN y mensajes por código de error. Sin React, HTTP ni storage (sin imports, probado en scripts/).
 * EN: Pure rules of the DIAN acquirer lookup.
 */

/** Tipos de documento admitidos por la consulta (guía DIAN). EN: Document types of the DIAN guide. */
export const TIPOS_DOCUMENTO_ADQUIRENTE_DIAN: ReadonlyArray<{ codigo: string; nombre: string }> = [
  { codigo: '13', nombre: 'Cédula de ciudadanía' },
  { codigo: '31', nombre: 'NIT' },
  { codigo: '22', nombre: 'Cédula de extranjería' },
  { codigo: '41', nombre: 'Pasaporte' },
  { codigo: '12', nombre: 'Tarjeta de identidad' },
  { codigo: '11', nombre: 'Registro civil' },
  { codigo: '21', nombre: 'Tarjeta de extranjería' },
  { codigo: '42', nombre: 'Documento de identificación extranjero' },
  { codigo: '47', nombre: 'PEP (Permiso Especial de Permanencia)' },
  { codigo: '48', nombre: 'PPT (Permiso Protección Temporal)' },
  { codigo: '50', nombre: 'NIT de otro país' },
  { codigo: '91', nombre: 'NUIP' },
];

/** Respuesta del backend. EN: Backend response. */
export interface ResultadoAdquirenteDian {
  ambiente: 'PRODUCCION' | 'HABILITACION';
  encontrado: boolean;
  nombre: string;
  email: string;
  codigo: string;
  mensaje: string;
  tipoDocumento: string;
  numeroDocumento: string;
  terceroExistente: { id: string; nombre: string; documento: string; email: string; activo: boolean } | null;
}

/** Abreviaturas con que el catálogo del sistema puede guardar cada código DIAN. EN: Catalog aliases per DIAN code. */
const ALIAS: Record<string, string[]> = {
  11: ['RC'], 12: ['TI'], 13: ['CC'], 21: ['TE'], 22: ['CE'], 31: ['NIT'], 41: ['PA', 'PAS', 'PASAPORTE'],
  42: ['DE', 'DIE'], 47: ['PEP'], 48: ['PPT'], 50: ['NITE'], 91: ['NUIP'],
};

/**
 * Código del catálogo del sistema que equivale al código DIAN (por código numérico o abreviatura); vacío si no existe.
 * EN: Catalog code equivalent to the DIAN code; empty when missing.
 */
export function codigoCatalogoDesdeDian(tipos: ReadonlyArray<{ codigo: string }>, codigoDian: string): string {
  const candidatos = [codigoDian, ...(ALIAS[codigoDian] ?? [])].map((c) => c.toUpperCase());
  return tipos.find((t) => candidatos.includes(String(t.codigo).trim().toUpperCase()))?.codigo ?? '';
}

/**
 * Datos iniciales del alta del tercero con lo que devolvió la DIAN (el usuario completa teléfono y ubicación).
 * NIT y NIT de otro país se registran como persona jurídica. `tipoDocumento` va con el código DIAN: el editor lo
 * traduce al código del catálogo cuando lo carga (`codigoCatalogoDesdeDian`).
 * EN: Initial third-party draft from the DIAN data.
 */
export function borradorTerceroDesdeDian(r: Pick<ResultadoAdquirenteDian, 'tipoDocumento' | 'numeroDocumento' | 'nombre' | 'email'>): {
  tipoPersona: 'NATURAL' | 'JURIDICA'; tipoDocumento: string; numeroDocumento: string; nombreCompleto: string; razonSocial: string; email: string;
} {
  const juridica = r.tipoDocumento === '31' || r.tipoDocumento === '50';
  return {
    tipoPersona: juridica ? 'JURIDICA' : 'NATURAL',
    tipoDocumento: r.tipoDocumento,
    numeroDocumento: r.numeroDocumento,
    nombreCompleto: juridica ? '' : r.nombre,
    razonSocial: juridica ? r.nombre : '',
    email: r.email,
  };
}

/** Validación anticipada (la real vive en el backend). EN: Early client-side check. */
export function errorEntradaAdquirente(tipo: string, numero: string): string | null {
  if (!TIPOS_DOCUMENTO_ADQUIRENTE_DIAN.some((t) => t.codigo === tipo)) return 'Selecciona el tipo de documento.';
  const limpio = numero.trim().replace(/[\s.]/g, '');
  if (limpio.length < 3 || limpio.length > 20) return 'Escribe el número de documento (3 a 20 caracteres).';
  return null;
}

/** Mensaje claro por código de error del backend. EN: Friendly message per error code. */
export function mensajeErrorAdquirente(codigo: string | undefined, mensaje: string): string {
  switch (codigo) {
    case 'DIAN_ADQUIRENTE_LIMITE': return 'Hiciste muchas consultas seguidas. Espera un minuto y vuelve a intentarlo.';
    case 'DIAN_ADQUIRENTE_NO_DISPONIBLE': return 'La DIAN no respondió. Puedes registrar el adquirente manualmente.';
    case 'DIAN_ADQUIRENTE_SIN_CONFIGURACION': return 'No hay una Configuración DIAN activa. Registra el adquirente manualmente.';
    default: return mensaje || 'No se pudo consultar el adquirente en la DIAN.';
  }
}
