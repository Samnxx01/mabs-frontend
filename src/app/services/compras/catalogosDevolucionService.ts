/**
 * Service de catálogos y configuración de devolución de compras — §3 y §12.3 (pantalla 3) del diseño
 * (`/api/inventario/compras/devoluciones/config/*`).
 *
 * Un único service genérico para los 6 catálogos (estados, transiciones, motivos, tipos, reglas de aprobación,
 * políticas) más configuración general, semilla y validación del flujo. Cada catálogo se describe en
 * {@link CATALOGOS_DEVOLUCION} (columnas y campos de formulario); así los componentes son genéricos y sin lógica.
 * EN: Generic catalog/config service for purchase-return parametrization (design §3).
 */
import { apiFetch } from '@/app/services/api';
import inventarioService from '@/app/services/inventarioService';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import { armarQuery } from './comprasFormato';
import { ejecutarAccionContable, traducirErrorCompras } from './erroresComprasService';
import { normalizarNiveles, validarNiveles } from '@/app/utils/compras/nivelesAprobacion';

const BASE = '/api/inventario/compras/devoluciones/config';
const MODULO = 'Configuración de devoluciones de compra';

/** Identificador de cada catálogo (segmento de la URL). */
export type RecursoCatalogo = 'estados' | 'transiciones' | 'motivos' | 'tipos' | 'reglas-aprobacion' | 'politicas';

/** Campo de formulario declarativo. */
export interface CampoCatalogo {
  nombre: string;
  etiqueta: string;
  /** `nivelesAprobacion`: editor de niveles con roles por nombre (reemplaza el JSON manual de las reglas). */
  tipo: 'texto' | 'numero' | 'booleano' | 'selectEstado' | 'selectProveedor' | 'selectTipoProveedor' | 'lista' | 'nivelesAprobacion';
  requerido?: boolean;
  ayuda?: string;
  opciones?: Array<{ valor: string; etiqueta: string }>;
}

/** Descriptor de un catálogo: título, columnas de la tabla y campos del formulario. */
export interface DescriptorCatalogo {
  recurso: RecursoCatalogo;
  titulo: string;
  descripcion: string;
  /** Campo que se muestra como nombre principal de la fila. */
  campoNombre: string;
  columnas: Array<{ campo: string; etiqueta: string; tipo?: 'booleano' | 'texto' }>;
  campos: CampoCatalogo[];
  /** El catálogo admite activar/desactivar (PATCH /:id/estado). */
  conEstado: boolean;
}

/** Dominio de los estados/transiciones del flujo de devolución. */
export const DOMINIO_DEVOLUCION = 'DEVOLUCION_COMPRA';

const FLAGS_TRANSICION: CampoCatalogo[] = [
  { nombre: 'requiereAprobacion', etiqueta: 'Requiere aprobación', tipo: 'booleano' },
  { nombre: 'aplicaKardex', etiqueta: 'Mueve inventario (kardex)', tipo: 'booleano' },
  { nombre: 'generaComprobanteContable', etiqueta: 'Genera comprobante contable', tipo: 'booleano' },
  { nombre: 'consumeDocumentoSoporte', etiqueta: 'Consume documento soporte', tipo: 'booleano' },
  { nombre: 'requiereNotaCredito', etiqueta: 'Requiere nota crédito', tipo: 'booleano' },
  { nombre: 'generaReversa', etiqueta: 'Genera reversa', tipo: 'booleano' },
  { nombre: 'validaReglas', etiqueta: 'Valida reglas', tipo: 'booleano' },
  { nombre: 'esFinal', etiqueta: 'Es transición final', tipo: 'booleano' },
];

/** Descriptores de los catálogos de §3 (única fuente de columnas y campos). */
export const CATALOGOS_DEVOLUCION: Record<RecursoCatalogo, DescriptorCatalogo> = {
  estados: {
    recurso: 'estados', titulo: 'Estados', descripcion: 'Estados del flujo de la devolución (exactamente uno inicial).',
    campoNombre: 'nombre', conEstado: true,
    columnas: [{ campo: 'codigo', etiqueta: 'Código' }, { campo: 'nombre', etiqueta: 'Nombre' }, { campo: 'orden', etiqueta: 'Orden' }, { campo: 'esEstadoInicial', etiqueta: 'Inicial', tipo: 'booleano' }],
    campos: [
      { nombre: 'codigo', etiqueta: 'Código', tipo: 'texto', requerido: true },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
      { nombre: 'esEstadoInicial', etiqueta: 'Es estado inicial', tipo: 'booleano' },
    ],
  },
  transiciones: {
    recurso: 'transiciones', titulo: 'Transiciones', descripcion: 'Acciones que llevan de un estado a otro y sus efectos (editor de flujo).',
    campoNombre: 'accion', conEstado: true,
    columnas: [{ campo: 'estadoOrigenCodigo', etiqueta: 'Origen' }, { campo: 'accion', etiqueta: 'Acción' }, { campo: 'estadoDestinoCodigo', etiqueta: 'Destino' }, { campo: 'requiereAprobacion', etiqueta: 'Aprobación', tipo: 'booleano' }, { campo: 'aplicaKardex', etiqueta: 'Kardex', tipo: 'booleano' }],
    campos: [
      { nombre: 'estadoOrigenId', etiqueta: 'Estado origen', tipo: 'selectEstado', requerido: true },
      { nombre: 'estadoDestinoId', etiqueta: 'Estado destino', tipo: 'selectEstado', requerido: true },
      { nombre: 'accion', etiqueta: 'Acción', tipo: 'texto', requerido: true, ayuda: 'Código de la acción, p. ej. ENVIAR, APROBAR, DESPACHAR.' },
      { nombre: 'nombre', etiqueta: 'Etiqueta del botón', tipo: 'texto' },
      ...FLAGS_TRANSICION,
    ],
  },
  motivos: {
    recurso: 'motivos', titulo: 'Motivos', descripcion: 'Motivos de devolución y sus exigencias.', campoNombre: 'nombre', conEstado: true,
    columnas: [{ campo: 'codigo', etiqueta: 'Código' }, { campo: 'nombre', etiqueta: 'Nombre' }, { campo: 'requiereEvidencia', etiqueta: 'Evidencia', tipo: 'booleano' }, { campo: 'activo', etiqueta: 'Activo', tipo: 'booleano' }],
    campos: [
      { nombre: 'codigo', etiqueta: 'Código', tipo: 'texto', requerido: true },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
      { nombre: 'requiereEvidencia', etiqueta: 'Requiere evidencia', tipo: 'booleano' },
      { nombre: 'requiereObservacion', etiqueta: 'Requiere observación', tipo: 'booleano' },
      { nombre: 'afectaCalificacionProveedor', etiqueta: 'Afecta calificación del proveedor', tipo: 'booleano' },
    ],
  },
  tipos: {
    recurso: 'tipos', titulo: 'Tipos', descripcion: 'Tipos de devolución (física, financiera, reposición...).', campoNombre: 'nombre', conEstado: true,
    columnas: [{ campo: 'codigo', etiqueta: 'Código' }, { campo: 'nombre', etiqueta: 'Nombre' }, { campo: 'afectaInventario', etiqueta: 'Inventario', tipo: 'booleano' }, { campo: 'requiereNotaCredito', etiqueta: 'Nota crédito', tipo: 'booleano' }, { campo: 'activo', etiqueta: 'Activo', tipo: 'booleano' }],
    campos: [
      { nombre: 'codigo', etiqueta: 'Código', tipo: 'texto', requerido: true },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
      { nombre: 'afectaInventario', etiqueta: 'Afecta inventario', tipo: 'booleano' },
      { nombre: 'requiereNotaCredito', etiqueta: 'Requiere nota crédito', tipo: 'booleano' },
      { nombre: 'permiteParcial', etiqueta: 'Permite devolución parcial', tipo: 'booleano' },
      { nombre: 'requiereRma', etiqueta: 'Requiere RMA', tipo: 'booleano' },
    ],
  },
  'reglas-aprobacion': {
    recurso: 'reglas-aprobacion', titulo: 'Reglas de aprobación', descripcion: 'Quién aprueba según el monto (rangos sin solaparse).', campoNombre: 'nombre', conEstado: true,
    columnas: [{ campo: 'nombre', etiqueta: 'Nombre' }, { campo: 'montoDesde', etiqueta: 'Desde' }, { campo: 'montoHasta', etiqueta: 'Hasta' }, { campo: 'activo', etiqueta: 'Activa', tipo: 'booleano' }],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'montoDesde', etiqueta: 'Monto desde', tipo: 'numero', requerido: true },
      { nombre: 'montoHasta', etiqueta: 'Monto hasta (vacío = sin tope)', tipo: 'numero' },
      { nombre: 'niveles', etiqueta: 'Niveles de aprobación', tipo: 'nivelesAprobacion', requerido: true },
    ],
  },
  politicas: {
    recurso: 'politicas', titulo: 'Políticas', descripcion: 'Política por proveedor o tipo de proveedor (PROVEEDOR > TIPO_PROVEEDOR > general).', campoNombre: 'alcance', conEstado: true,
    columnas: [{ campo: 'alcance', etiqueta: 'Alcance' }, { campo: 'aplicaA', etiqueta: 'Aplica a' }, { campo: 'plazoMaximoDias', etiqueta: 'Plazo (días)' }, { campo: 'permiteParcial', etiqueta: 'Parcial', tipo: 'booleano' }, { campo: 'activo', etiqueta: 'Activa', tipo: 'booleano' }],
    campos: [
      { nombre: 'alcance', etiqueta: 'Alcance', tipo: 'texto', requerido: true, opciones: [{ valor: 'PROVEEDOR', etiqueta: 'Proveedor' }, { valor: 'TIPO_PROVEEDOR', etiqueta: 'Tipo de proveedor' }] },
      { nombre: 'proveedorId', etiqueta: 'Proveedor', tipo: 'selectProveedor' },
      { nombre: 'tipoProveedorId', etiqueta: 'Tipo de proveedor', tipo: 'selectTipoProveedor' },
      { nombre: 'plazoMaximoDias', etiqueta: 'Plazo máximo (días)', tipo: 'numero' },
      { nombre: 'permiteParcial', etiqueta: 'Permite parcial', tipo: 'booleano' },
      { nombre: 'requiereRma', etiqueta: 'Requiere RMA', tipo: 'booleano' },
      { nombre: 'porcentajePenalidad', etiqueta: 'Penalidad (%)', tipo: 'numero' },
    ],
  },
};

/** Orden en que se muestran las pestañas de configuración. */
// Todos los listados del menú muestran el consecutivo asignado por el servidor.
Object.values(CATALOGOS_DEVOLUCION).forEach((d) => {
  if (!d.columnas.some((c) => c.campo === 'orden')) d.columnas.unshift({ campo: 'orden', etiqueta: 'Orden' });
});

/** Repara históricos de todos los catálogos, sin crear entradas de semilla. */
export async function normalizarOrdenCatalogos(): Promise<void> {
  await apiFetch(`${BASE}/orden/normalizar`, { method: 'POST', body: {}, modulo: MODULO });
}

export const ORDEN_CATALOGOS: RecursoCatalogo[] = ['estados', 'transiciones', 'motivos', 'tipos', 'reglas-aprobacion', 'politicas'];

/** Fila genérica de catálogo ya normalizada. `id` es el id público (`iud`); `datos` conserva el DTO. */
export interface FilaCatalogo {
  id: string;
  activo: boolean;
  datos: Record<string, unknown>;
}

/** Configuración general (§3.6). */
export interface ConfigGeneralDevolucion {
  habilitado: boolean;
  metodoCosto: 'COSTO_ORIGEN' | 'COSTO_VIGENTE';
  exigeNotaCreditoParaCerrar: boolean;
  diasMaxEsperaNotaCredito: number;
  plazoMaximoDiasPorDefecto: number;
  toleranciaConciliacionNc: number;
  /** Roles que aprueban cuando ninguna regla de aprobación aplica al monto. */
  rolAprobadorPorDefectoIds: string[];
  [otro: string]: unknown;
}

/** Resultado de validar el flujo (un estado inicial, final alcanzable...). */
export interface ValidacionFlujo {
  valido: boolean;
  errores: string[];
  advertencias: string[];
}

/** Opción de un selector. */
export interface OpcionSelect { valor: string; etiqueta: string }

/**
 * Proveedores y tipos de proveedor activos para los selectores de políticas. Reutiliza el servicio de inventario
 * (colecciones inventarioproveedors e inventariotipoproveedors).
 */
export async function listarOpcionesProveedores(): Promise<{ proveedores: OpcionSelect[]; tipos: OpcionSelect[] }> {
  try {
    const [proveedores, tipos] = await Promise.all([inventarioService.listarProveedoresCompra(), inventarioService.listarTiposProveedor()]);
    const activos = <T,>(lista: T[]): T[] => lista.filter((x) => (x as { estado?: unknown }).estado !== false);
    return {
      proveedores: activos(proveedores).map((x) => ({ valor: adminEntityId(x), etiqueta: x.nit ? `${x.nombre} · ${x.nit}` : x.nombre })),
      tipos: activos(tipos).map((x) => ({ valor: adminEntityId(x), etiqueta: x.codigo ? `${x.nombre} (${x.codigo})` : x.nombre })),
    };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudieron cargar los proveedores.');
  }
}

/** Añade a cada política el nombre del proveedor o tipo al que aplica (solo presentación). */
export function enriquecerPoliticas(filas: FilaCatalogo[], proveedores: OpcionSelect[], tipos: OpcionSelect[]): FilaCatalogo[] {
  const nombre = (opciones: OpcionSelect[], ref: unknown): string => opciones.find((o) => o.valor === adminEntityId(ref))?.etiqueta ?? '—';
  return filas.map((f) => ({
    ...f,
    datos: { ...f.datos, aplicaA: f.datos.alcance === 'PROVEEDOR' ? nombre(proveedores, f.datos.proveedorId) : nombre(tipos, f.datos.tipoProveedorId) },
  }));
}

const normalizarFila = (d: unknown): FilaCatalogo => ({ id: adminEntityId(d), activo: leerProp(d, 'activo') !== false, datos: (d ?? {}) as FilaCatalogo['datos'] });

/**
 * Lista un catálogo. Para `estados`/`transiciones` completa los códigos de estado en cada transición (presentación).
 * @param recurso Catálogo.
 * @param opciones `soloActivos` para selects.
 * Endpoint: GET /api/inventario/compras/devoluciones/config/{catálogo} — `{ ok, total, data }`. Errores: ErrorCompras. Caché: la pone el hook. Hook: useCatalogosDevolucion y useCatalogoCrud.
 */
export async function listarCatalogo(recurso: RecursoCatalogo, opciones: { soloActivos?: boolean } = {}, signal?: AbortSignal): Promise<FilaCatalogo[]> {
  try {
    const query = armarQuery({ dominio: recurso === 'estados' || recurso === 'transiciones' ? DOMINIO_DEVOLUCION : undefined, soloActivos: opciones.soloActivos ? 'true' : undefined });
    const resp = await apiFetch(`${BASE}/${recurso}${query}`, { method: 'GET', signal, modulo: MODULO });
    return (Array.isArray(resp?.data) ? resp.data : []).map(normalizarFila);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar el catálogo.');
  }
}

/**
 * Enriquece las transiciones con el código de sus estados origen/destino (solo presentación).
 * @param transiciones Filas de transiciones.
 * @param estados Filas de estados.
 */
export function enriquecerTransiciones(transiciones: FilaCatalogo[], estados: FilaCatalogo[]): FilaCatalogo[] {
  const codigo = (id: unknown): string => String(estados.find((e) => e.id === adminEntityId(id))?.datos?.codigo ?? '—');
  return transiciones.map((t) => ({
    ...t,
    datos: { ...t.datos, estadoOrigenCodigo: codigo(t.datos.estadoOrigenId), estadoDestinoCodigo: codigo(t.datos.estadoDestinoId) },
  }));
}

/**
 * Crea o actualiza una fila de catálogo. Convierte el texto de campos tipo `lista` (JSON) a su valor.
 * @param recurso Catálogo.
 * @param id Id público; `null` para crear.
 * @param valores Valores del formulario.
 * Endpoint: POST /api/inventario/compras/devoluciones/config/{catálogo} o PUT /api/inventario/compras/devoluciones/config/{catálogo}/{id} — `{ ok, data }`. Errores: ErrorCompras. Sin caché. Hook: useCatalogoCrud.
 */
export async function guardarCatalogo(recurso: RecursoCatalogo, id: string | null, valores: Record<string, unknown>): Promise<FilaCatalogo> {
  try {
    const payload: Record<string, unknown> = { ...valores };
    // El orden se asigna en el servidor; nunca reenviar el de una fila editada.
    delete payload.orden;
    CATALOGOS_DEVOLUCION[recurso].campos.forEach((c) => {
      // Un selector sin elegir viaja como null: una cadena vacía no es un id válido.
      if ((c.tipo === 'selectProveedor' || c.tipo === 'selectTipoProveedor') && !valores[c.nombre]) payload[c.nombre] = null;
      if (c.tipo === 'numero') payload[c.nombre] = valores[c.nombre] === '' || valores[c.nombre] == null ? null : Number(valores[c.nombre]);
      if (c.tipo === 'nivelesAprobacion') {
        // Se normaliza y valida aquí también: el editor ya lo hace, pero el payload no debe salir con niveles vacíos.
        const niveles = normalizarNiveles(valores[c.nombre]);
        const error = validarNiveles(niveles);
        if (error) throw new Error(error);
        payload[c.nombre] = niveles;
      }
      if (c.tipo === 'lista' && typeof valores[c.nombre] === 'string') {
        try { payload[c.nombre] = JSON.parse(String(valores[c.nombre] || '[]')); } catch { throw new Error(`El campo "${c.etiqueta}" no es un JSON válido.`); }
      }
    });
    if (recurso === 'estados' || recurso === 'transiciones') payload.dominio = DOMINIO_DEVOLUCION;
    const resp = await apiFetch(id ? `${BASE}/${recurso}/${adminEntityIdForPath(id)}` : `${BASE}/${recurso}`, { method: id ? 'PUT' : 'POST', body: payload, modulo: MODULO });
    return normalizarFila(resp?.data);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo guardar el registro.');
  }
}

/**
 * Activa o desactiva una fila (acción barata y reversible: el hook puede aplicarla de forma optimista).
 * @param recurso Catálogo.
 * @param id Id público.
 * @param activo Nuevo estado.
 * Endpoint: PATCH /api/inventario/compras/devoluciones/config/{catálogo}/{id}/estado — `{ ok, data }`. Errores: ErrorCompras. Sin caché. Hook: useCatalogoCrud.
 */
export async function cambiarActivoCatalogo(recurso: RecursoCatalogo, id: string, activo: boolean): Promise<FilaCatalogo> {
  try {
    const dominio = recurso === 'estados' || recurso === 'transiciones' ? DOMINIO_DEVOLUCION : undefined;
    const resp = await apiFetch(`${BASE}/${recurso}/${adminEntityIdForPath(id)}/estado`, { method: 'PATCH', body: { activo, dominio }, modulo: MODULO });
    return normalizarFila(resp?.data);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cambiar el estado del registro.');
  }
}

/** Valores por defecto de la configuración general. */
const DEFECTO_GENERAL: ConfigGeneralDevolucion = {
  habilitado: true, metodoCosto: 'COSTO_ORIGEN', exigeNotaCreditoParaCerrar: false,
  diasMaxEsperaNotaCredito: 30, plazoMaximoDiasPorDefecto: 30, toleranciaConciliacionNc: 0,
  rolAprobadorPorDefectoIds: [],
};

/** Completa con valores por defecto y expone los ids de roles como texto (pueden venir poblados u ofuscados). */
const mapearConfigGeneral = (data: unknown): ConfigGeneralDevolucion => {
  const config = { ...DEFECTO_GENERAL, ...((data && typeof data === 'object' ? data : {}) as Partial<ConfigGeneralDevolucion>) };
  const roles: unknown[] = Array.isArray(config.rolAprobadorPorDefectoIds) ? config.rolAprobadorPorDefectoIds : [];
  return { ...config, rolAprobadorPorDefectoIds: roles.map((r) => adminEntityId(r)).filter(Boolean) };
};

/**
 * Lee la configuración general `compras.devoluciones` (§3.6).
 * Endpoint: GET /api/inventario/compras/devoluciones/config/general — `{ ok, data }`, completa con valores por defecto. Errores: ErrorCompras. Caché: la pone el hook. Hook: useConfigGeneralDevolucion.
 */
export async function obtenerConfigGeneral(signal?: AbortSignal): Promise<ConfigGeneralDevolucion> {
  try {
    const resp = await apiFetch(`${BASE}/general`, { method: 'GET', signal, modulo: MODULO });
    return mapearConfigGeneral(resp?.data);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar la configuración general.');
  }
}

/**
 * Guarda la configuración general.
 * Endpoint: PUT /api/inventario/compras/devoluciones/config/general — `{ ok, data }`. Errores: ErrorCompras. Sin caché. Hook: useConfigGeneralDevolucion.
 * @param valores Campos modificados.
 */
export async function guardarConfigGeneral(valores: Partial<ConfigGeneralDevolucion>): Promise<ConfigGeneralDevolucion> {
  try {
    const resp = await apiFetch(`${BASE}/general`, { method: 'PUT', body: valores, modulo: MODULO });
    return mapearConfigGeneral(resp?.data);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo guardar la configuración general.');
  }
}

/**
 * Ejecuta la semilla idempotente de catálogos (estados, motivos, tipos...). Acción de configuración con idempotencia.
 * Endpoint: POST /api/inventario/compras/devoluciones/config/semilla — `{ ok, data }`, envía Idempotency-Key. Errores: ErrorCompras. Sin caché. Hook: useConfigGeneralDevolucion.
 */
export function ejecutarSemilla(): Promise<unknown> {
  return ejecutarAccionContable('devolucion-compra:semilla', async (idempotencyKey) => (
    apiFetch(`${BASE}/semilla`, { method: 'POST', body: {}, headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO })
  ));
}

/**
 * Valida el flujo parametrizado (un estado inicial, un final alcanzable).
 * Endpoint: GET /api/inventario/compras/devoluciones/config/flujo/validacion — `{ ok, data: { valido, problemas } }`. Errores: ErrorCompras. Sin caché. Hook: useConfigGeneralDevolucion.
 */
export async function validarFlujo(signal?: AbortSignal): Promise<ValidacionFlujo> {
  try {
    const resp = await apiFetch(`${BASE}/flujo/validacion${armarQuery({ dominio: DOMINIO_DEVOLUCION })}`, { method: 'GET', signal, modulo: MODULO });
    const d = resp?.data ?? {};
    return {
      valido: d.valido !== false,
      // El backend entrega `problemas[]` (evaluarFlujo); se acepta también `errores[]` por compatibilidad con el contrato.
      errores: (Array.isArray(d.problemas) ? d.problemas : Array.isArray(d.errores) ? d.errores : []).map((e: unknown) => String(leerProp(e, 'mensaje') ?? e)),
      advertencias: (Array.isArray(d.advertencias) ? d.advertencias : []).map((e: unknown) => String(leerProp(e, 'mensaje') ?? e)),
    };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo validar el flujo.');
  }
}
