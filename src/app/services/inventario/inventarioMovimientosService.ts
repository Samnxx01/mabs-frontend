/** Reglas de movimientos y documentos de inventario. Sin React ni notificaciones. */
import { mensajeErrorComprasInventario } from '@/app/utils/inventarioComprasMensajes';
import inventarioService, { type InventarioOrdenCompra, type InventarioTipoMovimiento } from '../inventarioService';
import { type MovimientoForm, esTipoTrasladoBodega } from './inventarioFormulariosService';
import { esCodigoEntradaCompra, idTipoMovimiento } from './inventarioTipoMovimientoKardex';
import { getOrdenCompraId } from './ordenCompraIdUtils';
export class ErrorMovimientoInventario extends Error {
    readonly opciones: {
        autoClose?: number;
    };
    constructor(message: string, opciones: {
        autoClose?: number;
    } = {}) { super(message); this.opciones = opciones; }
}
/** Valida traslados, documentos, SKU/bodega y cantidades pendientes antes de escribir. */
export function prepararMovimientoInventario(movimientoForm: MovimientoForm, tiposMovimientoEntradaActivos: InventarioTipoMovimiento[], ordenesCompra: InventarioOrdenCompra[]) {
    const cantidad = Number(movimientoForm.cantidad);
    const costoUnitario = Number(movimientoForm.costoUnitario || 0);
    const tipoSeleccionado = tiposMovimientoEntradaActivos.find((tipo) => idTipoMovimiento(tipo) === String(movimientoForm.tipoMovimientoConfigId || '').trim());
    const esTraslado = esTipoTrasladoBodega(tipoSeleccionado?.codigo);
    const esSalidaConComprobante = tipoSeleccionado?.naturaleza === 'SALIDA' && !esTraslado;
    const esEntradaCompraPorTipo = tipoSeleccionado?.naturaleza === 'ENTRADA'
        && esCodigoEntradaCompra(tipoSeleccionado?.codigo);
    const motivoRegistro = movimientoForm.motivo === 'OTRO'
        ? movimientoForm.motivoPersonalizado.trim().toUpperCase()
        : movimientoForm.motivo;
    if (!movimientoForm.sku.trim() || !movimientoForm.bodega.trim() || !cantidad || cantidad <= 0) {
        throw new ErrorMovimientoInventario('SKU, bodega y cantidad mayor a 0 son obligatorios.');
    }
    if (!tipoSeleccionado) {
        throw new ErrorMovimientoInventario('Selecciona un tipo de movimiento.');
    }
    if (tipoSeleccionado.naturaleza === 'ENTRADA' && costoUnitario < 0) {
        throw new ErrorMovimientoInventario('El costo unitario no puede ser negativo.');
    }
    if (esTraslado) {
        if (!movimientoForm.bodega.trim() || !movimientoForm.bodegaDestino.trim()) {
            throw new ErrorMovimientoInventario('Selecciona bodega origen y bodega destino.');
        }
        if (movimientoForm.bodega.trim() === movimientoForm.bodegaDestino.trim()) {
            throw new ErrorMovimientoInventario('La bodega destino debe ser distinta a la origen.');
        }
    }
    else if (!esEntradaCompraPorTipo && (!movimientoForm.documentoTipo.trim() || !movimientoForm.documentoNumero.trim())) {
        throw new ErrorMovimientoInventario('El documento soporte es obligatorio.');
    }
    if (esEntradaCompraPorTipo && !movimientoForm.recepcionCompraId) {
        throw new ErrorMovimientoInventario('Selecciona un comprobante de entrada. Créelo y confírmelo primero en la pestaña Orden-Compra si aún no aparece en la lista.', { autoClose: 10000 });
    }
    if (esEntradaCompraPorTipo && !movimientoForm.recepcionLineaKey) {
        throw new ErrorMovimientoInventario('Selecciona la línea / SKU del comprobante de entrada.');
    }
    if (esSalidaConComprobante && !movimientoForm.recepcionCompraId) {
        throw new ErrorMovimientoInventario('Selecciona el comprobante de entrada asociado.');
    }
    if (esSalidaConComprobante && movimientoForm.recepcionCompraId && !movimientoForm.recepcionLineaKey) {
        throw new ErrorMovimientoInventario('Selecciona el SKU / línea del comprobante.');
    }
    if (!esTraslado && movimientoForm.motivo === 'OTRO' && !movimientoForm.motivoPersonalizado.trim()) {
        throw new ErrorMovimientoInventario('Escribe el motivo del movimiento.');
    }
    if (tipoSeleccionado.naturaleza === 'ENTRADA' && movimientoForm.ordenCompraId) {
        const orden = ordenesCompra.find((oc) => getOrdenCompraId(oc) === movimientoForm.ordenCompraId);
        const itemIndex = Number(movimientoForm.ordenCompraItemIndex);
        const item = orden?.items?.[itemIndex];
        const pendiente = item ? Math.max(0, Number(item.cantidadOrdenada || 0) - Number(item.cantidadRecibida || 0)) : 0;
        if (!orden || !item || !Number.isInteger(itemIndex)) {
            throw new ErrorMovimientoInventario('Selecciona la linea de la orden de compra.');
        }
        if (movimientoForm.sku.trim().toUpperCase() !== String(item.sku || '').trim().toUpperCase() ||
            movimientoForm.bodega.trim() !== String(item.bodega || '').trim()) {
            throw new ErrorMovimientoInventario('El SKU y la bodega deben corresponder a la linea seleccionada de la OC.');
        }
        if (pendiente <= 0) {
            throw new ErrorMovimientoInventario(mensajeErrorComprasInventario(new Error('No hay cantidades pendientes por recibir en esta orden.')), { autoClose: 9000 });
        }
        if (cantidad > pendiente) {
            throw new ErrorMovimientoInventario(mensajeErrorComprasInventario(new Error(`Cantidad recibida para ${movimientoForm.sku.trim()} excede el pendiente (${pendiente}).`)), { autoClose: 9000 });
        }
    }
    return { cantidad, costoUnitario, tipoSeleccionado, esTraslado, esEntradaCompraPorTipo, motivoRegistro };
}
/** Conserva el payload del flujo de registro manual. */
export const registrarKardexRecepcionOrdenCompraDesdeFormulario = (movimientoForm: MovimientoForm) => inventarioService.registrarKardexRecepcionOrdenCompra(movimientoForm.recepcionCompraId, {
    estado: true,
    aplicarKardex: true,
    confirmar: true,
});
/** Conserva el payload del flujo de registro manual. */
export const registrarRecepcionOrdenCompraDesdeFormulario = (movimientoForm: MovimientoForm, cantidad: number) => inventarioService.registrarRecepcionOrdenCompra(movimientoForm.ordenCompraId, {
    confirmar: true,
    aplicarKardex: true,
    numeroRecepcion: movimientoForm.documentoNumero.trim(),
    documentoSoporte: {
        tipo: movimientoForm.documentoTipo.trim(),
        numero: movimientoForm.documentoNumero.trim(),
    },
    items: [{
            ordenItemIndex: Number(movimientoForm.ordenCompraItemIndex),
            sku: movimientoForm.sku.trim(),
            cantidadRecibida: cantidad,
        }],
});
/** Conserva el payload del flujo de registro manual. */
export const registrarTrasladoDesdeFormulario = (movimientoForm: MovimientoForm, cantidad: number, motivoRegistro: string) => inventarioService.registrarTraslado({
    sku: movimientoForm.sku.trim(),
    bodegaOrigen: movimientoForm.bodega.trim(),
    bodegaDestino: movimientoForm.bodegaDestino.trim(),
    cantidad,
    tipoMovimientoConfigId: movimientoForm.tipoMovimientoConfigId,
    motivo: motivoRegistro || movimientoForm.motivo,
    documentoRelacionado: {
        tipo: movimientoForm.documentoTipo.trim() || 'TRASLADO_BODEGA',
        numero: movimientoForm.documentoNumero.trim() || `TR-${Date.now()}`,
    },
});
/** Prepara documento relacionado y selecciona entrada o salida en el adaptador. */
export function registrarMovimientoSimple(movimientoForm: MovimientoForm, cantidad: number, costoUnitario: number, motivoRegistro: string, tipoSeleccionado: InventarioTipoMovimiento) {
    const payload = {
        sku: movimientoForm.sku.trim(),
        tipoMovimientoConfigId: movimientoForm.tipoMovimientoConfigId,
        bodega: movimientoForm.bodega.trim(),
        cantidad,
        costoUnitario,
        motivo: motivoRegistro,
        documentoRelacionado: {
            tipo: movimientoForm.documentoTipo.trim(),
            numero: movimientoForm.documentoNumero.trim(),
            ...(movimientoForm.recepcionCompraId
                ? { idExterno: movimientoForm.recepcionCompraId }
                : {}),
        },
    };
    return tipoSeleccionado.naturaleza === 'ENTRADA' ? inventarioService.registrarEntrada(payload) : inventarioService.registrarSalida(payload);
}
