/** Contratos del módulo integral. Presentación consume modelos de vista; solo este servicio conoce los DTO HTTP. */
export type TipoParametro = 'FISCAL' | 'LIBRO' | 'REGLA' | 'IMPUESTO' | 'COMPROBANTE';
export type SeccionContable = 'cuentas' | 'parametros' | 'periodos' | 'libros' | 'conciliacion' | 'simulador' | 'actividad';
export interface EntidadContable { _id: string; razonSocial: string; pais: string; identificacionTributaria: string; propietarioId: string; activo: boolean; version: number; autorizaciones: { usuarioId: string; acciones: string[] }[] }
export interface CuentaContable { _id: string; codigo: string; nombre: string; naturaleza: string; clasificacion: string; padreId: string | null; nivel: number; permiteMovimientos: boolean; activo: boolean; version: number; vigenteDesde: string; vigenteHasta: string | null; [campo: string]: unknown }
export interface ParametroContable { _id: string; tipo: TipoParametro; codigo: string; nombre: string; version: number; datos: Record<string, unknown>; estado: string; vigenteDesde: string; vigenteHasta: string | null; fuenteNormativa: string }
export interface PeriodoContable { _id: string; codigo: string; desde: string; hasta: string; estado: string; revision: number; controles: { codigo: string; conforme: boolean; soporte: string }[]; evidenciaCierre?: Record<string, unknown> | null }
export interface SolicitudContable { _id: string; status: string; lastError?: string | null; payload?: { hechoId: string; modulo: string; evento: string; documento?: { numero: string } } }
export interface LineaSimulada { cuenta: string; cuentaNombre: string; debito: number; credito: number; terceroId?: string | null; centroCostos?: string | null; sucursal?: string | null }
export interface SimulacionContable { omitido: boolean; motivo?: string; planes: { regla: ParametroContable; totalCentavos: number; lineas: LineaSimulada[]; libros: { codigo: string; version: number }[]; tributos: { codigo: string; tratamiento: string; valorFuncionalCentavos: number }[] }[] }
export interface LibroGenerado { data: Record<string, unknown>[]; total: number; page: number; limit: number; libro: { codigo: string; nombre: string; version: number; columnas: string[]; agrupacion: string; moneda: string }; totales: { debitoCentavos: string; creditoCentavos: string }; saldosIniciales: { cuenta: string; saldoCentavos: string }[] }
export interface CatalogoContable { acciones: string[]; tiposParametro: TipoParametro[]; estadosPeriodo: string[]; agrupaciones: string[]; redondeos: string[]; columnasLibro: string[] }
export type ValoresFormulario = Record<string, string | boolean>;
export interface OpcionCampo { valor: string; etiqueta: string }
export interface CampoContable { clave: string; etiqueta: string; tipo?: 'text' | 'number' | 'date' | 'datetime-local' | 'checkbox' | 'textarea' | 'select'; requerido?: boolean; opciones?: OpcionCampo[]; ayuda?: string }
export interface CampoVisible extends CampoContable { valor: string | boolean }
export type FormularioContable = 'entidad' | 'cuenta' | 'parametro' | 'periodo' | 'control' | 'conciliacion' | 'permisos';
export interface FilaVistaContable { id: string; celdas: string[]; acciones: { clave: string; etiqueta: string; deshabilitada?: boolean }[] }
export interface TablaVistaContable { columnas: string[]; filas: FilaVistaContable[] }
