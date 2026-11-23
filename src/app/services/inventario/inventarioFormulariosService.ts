/**
 * @module Contratos, valores iniciales e identificadores de formularios de inventario.
 * Resuelve relaciones de motivos y tipos de movimiento sin depender de React o componentes.
 */
import { type AjustePayload, type BodegaInventario, type InventarioMotivoMovimiento, type MotivoMovimiento } from "@/app/services/inventarioService";
import type { SkuForm, TipoMovimientoDraft, UnidadMedidaDraft } from "@/app/types/inventarioProductosPresentacion";
export const getBodegaId = (bodega: BodegaInventario | null | undefined): string => String(bodega?._id || bodega?.iud || '').trim();
export const idTipoMovimientoDeMotivo = (motivo: InventarioMotivoMovimiento): string => {
    const relacion = motivo.tipoMovimientoId;
    if (typeof relacion === 'string')
        return relacion.trim();
    return String(motivo.tipoMovimientoReferenciaId
        || relacion?._id
        || relacion?.iud
        || motivo.tipoMovimiento?._id
        || motivo.tipoMovimiento?.iud
        || '').trim();
};
export const resolverMotivoPorTipo = (motivos: InventarioMotivoMovimiento[], tipoMovimientoId: string): string => motivos.find((motivo) => idTipoMovimientoDeMotivo(motivo) === String(tipoMovimientoId || '').trim())?.codigo || '';
export type BodegaFormState = {
    nombre: string;
    descripcion: string;
    depId: string;
    ciudadId: string;
    /** Otros municipios del mismo departamento (subnodos); la ciudad del select es siempre la cabecera */
    municipiosExtra: string[];
    /** Solo relevante al editar; en creación se ignora (API asume activa) */
    estado: boolean;
};
export const bodegaFormVacio = (): BodegaFormState => ({
    nombre: '',
    descripcion: '',
    depId: '',
    ciudadId: '',
    municipiosExtra: [],
    estado: true,
});
export type MovimientoForm = {
    tipo: 'ENTRADA' | 'SALIDA';
    tipoMovimientoConfigId: string;
    ordenCompraId: string;
    ordenCompraItemIndex: string;
    recepcionCompraId: string;
    recepcionLineaKey: string;
    sku: string;
    bodega: string;
    bodegaDestino: string;
    cantidad: string;
    costoUnitario: string;
    motivo: MotivoMovimiento;
    motivoPersonalizado: string;
    documentoTipo: string;
    documentoNumero: string;
};
export const movimientoInicial: MovimientoForm = {
    tipo: 'ENTRADA',
    tipoMovimientoConfigId: '',
    ordenCompraId: '',
    ordenCompraItemIndex: '',
    recepcionCompraId: '',
    recepcionLineaKey: '',
    sku: '',
    bodega: '',
    bodegaDestino: '',
    cantidad: '',
    costoUnitario: '',
    motivo: '',
    motivoPersonalizado: '',
    documentoTipo: 'DOCUMENTO_SOPORTE',
    documentoNumero: '',
};
export const esTipoTrasladoBodega = (codigo?: string): boolean => String(codigo || '').trim().toUpperCase() === 'TRASLADO_BODEGA';
export const ajusteInicial: AjustePayload = {
    recepcionCompraId: '',
    sku: '',
    bodega: '',
    bodegaDestino: '',
    tipoAjusteCodigo: 'AJUSTE_POSITIVO',
    causal: 'OTRO',
    cantidad: 1,
    costoUnitarioReferencia: 0,
    observacion: '',
};
export const skuFormInicial: SkuForm = {
    sku: '',
    codigoBarras: '',
    nombre: '',
    precio: '1',
    tipo: 'FISICO',
    unidadMedida: 'UNIDAD',
    stockMinimo: '0',
    stockKardex: '0',
    descripcion: '',
};
export const tipoMovimientoDraftInicial: TipoMovimientoDraft = {
    codigo: '',
    nombre: '',
    descripcion: '',
    naturaleza: 'ENTRADA',
    estado: true,
};
export const unidadMedidaDraftInicial: UnidadMedidaDraft = {
    codigo: '',
    nombre: '',
    tipoUnidad: '',
    descripcion: '',
    estado: true,
    esUnidadBaseInventario: true,
    unidadBaseRelacionadaId: '',
    factorConversionHaciaBase: '',
};
