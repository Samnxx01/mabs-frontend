/**
 * Convierte la respuesta de una operación de Gobernanza en un resumen legible: mensaje, estado y campos con
 * nombre en lugar de ids. Función pura: sin React, HTTP ni estado.
 */
import { etiquetaDeOpcion, type OpcionAltaTenant } from '@/app/services/gobernanza/altaTenantResultadoVista';

export type FilaResultado = { etiqueta: string; valores: string[] };

export type ResultadoOperacion = {
  tipo: 'progreso' | 'exito' | 'error';
  mensaje: string;
  /** Código jerárquico del documento devuelto, si lo tiene. */
  codigo: string;
  /** Estado del documento; nulo cuando la respuesta no lo informa. */
  activo: boolean | null;
  filas: FilaResultado[];
  /** Respuesta completa, para soporte. Vacía mientras la operación está en curso. */
  detalle: string;
  /** No hay resumen posible: la respuesta completa se muestra abierta. */
  detalleAbierto: boolean;
};

type Selects = Record<string, OpcionAltaTenant[]>;
type Objeto = Record<string, unknown>;

export const SIN_NOMBRE = 'Sin nombre disponible';

const esObjeto = (valor: unknown): valor is Objeto => valor !== null && typeof valor === 'object' && !Array.isArray(valor);
const texto = (valor: unknown): string => (typeof valor === 'string' || typeof valor === 'number' ? String(valor).trim() : '');
const idDe = (valor: unknown): string => (esObjeto(valor) ? texto(valor.iud) || texto(valor._id) || texto(valor.id) : texto(valor));

/** Quita lo que solo sirve en los selectores: el id al final («ROL | pid2_…») y la repetición («GET (GET)»). */
const limpiarEtiqueta = (etiqueta: string): string => etiqueta
  .replace(/\s*\|\s*(?:pid2_[\w-]+|[a-f\d]{24})\s*$/i, '')
  .replace(/^(.+?)\s*\(\1\)$/i, '$1')
  .trim();

/** Nombre del id según el catálogo; nunca devuelve el identificador. */
function nombreDe(opciones: OpcionAltaTenant[] | undefined, valor: unknown): string {
  const id = idDe(valor);
  if (!id) return '';
  const etiqueta = etiquetaDeOpcion(opciones, id);
  if (!etiqueta || etiqueta === id || /^pid2_/.test(etiqueta)) return SIN_NOMBRE;
  return limpiarEtiqueta(etiqueta) || SIN_NOMBRE;
}

const nombresDe = (opciones: OpcionAltaTenant[] | undefined, valores: unknown): string[] => (
  Array.isArray(valores) ? valores.map((valor) => nombreDe(opciones, valor)).filter(Boolean) : []
);

export function fechaLegible(valor: unknown): string {
  const fecha = new Date(texto(valor));
  return texto(valor) && !Number.isNaN(fecha.getTime())
    ? fecha.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
    : '';
}

/** Campos conocidos del documento, en el orden en que se leen; los ausentes o vacíos no aparecen. */
export function filasDeDocumento(documento: Objeto, selects: Selects): FilaResultado[] {
  const principal = idDe(documento.apisDominios);
  const adicionales = Array.isArray(documento.apisDominiosIds)
    ? documento.apisDominiosIds.filter((valor) => idDe(valor) !== principal)
    : [];
  const filas: FilaResultado[] = [
    { etiqueta: 'Depende de', valores: [texto(documento.codigoPadre)] },
    { etiqueta: 'Tipo de tenant', valores: [nombreDe(selects.tipo_tenant, documento.tipo_tenant)] },
    { etiqueta: 'Rol', valores: [nombreDe(selects.rolesMabs, documento.rolesMabs) || nombreDe(selects.rolesGlobales, documento.rolGlobal)] },
    // Las reglas guardan sus dominios como lista; los tenants, un principal y los adicionales.
    ...(Array.isArray(documento.apisDominios)
      ? [{ etiqueta: 'Dominios', valores: nombresDe(selects.apisDominios, documento.apisDominios) }]
      : [
        { etiqueta: 'Dominio principal', valores: [nombreDe(selects.apisDominios, documento.apisDominios)] },
        { etiqueta: 'Dominios adicionales', valores: nombresDe(selects.apisDominios, adicionales) },
      ]),
    { etiqueta: 'Acciones permitidas', valores: nombresDe(selects.accionesUsu, documento.accionesUsu) },
    { etiqueta: 'Última actualización', valores: [fechaLegible(documento.updatedAt)] },
  ];
  return filas
    .map((fila) => ({ ...fila, valores: fila.valores.filter(Boolean) }))
    .filter((fila) => fila.valores.length > 0);
}

/**
 * @param respuesta Texto JSON guardado como resultado del endpoint.
 * @param selects Catálogos ya cargados en la pantalla, para traducir ids a nombres.
 * @returns Nulo cuando todavía no hay respuesta.
 */
export function construirResultadoOperacion(respuesta: string | null | undefined, selects: Selects = {}): ResultadoOperacion | null {
  if (!respuesta) return null;
  const base = { codigo: '', activo: null, filas: [], detalle: respuesta, detalleAbierto: false };

  let raiz: unknown;
  try {
    raiz = JSON.parse(respuesta);
  } catch {
    return { ...base, tipo: 'exito', mensaje: 'Respuesta recibida', detalleAbierto: true };
  }
  if (!esObjeto(raiz)) return { ...base, tipo: 'exito', mensaje: 'Respuesta recibida', detalleAbierto: true };

  if (raiz.status === 'running') return { ...base, tipo: 'progreso', mensaje: 'Procesando la operación…', detalle: '' };
  if (raiz.ok === false) {
    return { ...base, tipo: 'error', mensaje: texto(raiz.error) || texto(raiz.msg) || 'No se pudo completar la operación.' };
  }

  const documento = esObjeto(raiz.data) ? raiz.data : raiz;
  const codigo = texto(documento.codigoJerarquia);
  const filas = filasDeDocumento(documento, selects);
  const mensaje = texto(raiz.msg);
  return {
    ...base,
    tipo: 'exito',
    mensaje: mensaje || 'Operación completada correctamente',
    codigo,
    activo: typeof documento.estado === 'boolean' ? documento.estado : null,
    filas,
    // Una consulta sin tabla propia no debe esconder sus datos.
    detalleAbierto: !filas.length && !codigo && !(mensaje && raiz.data === undefined),
  };
}
