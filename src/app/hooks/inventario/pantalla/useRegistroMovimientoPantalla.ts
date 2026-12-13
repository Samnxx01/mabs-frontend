/** @module Registro de un movimiento en kardex (compra, traslado o simple) en segundo plano. */
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import { MovimientoForm, movimientoInicial } from "@/app/services/inventario/inventarioFormulariosService";
import * as movimientoDominio from "@/app/services/inventario/inventarioMovimientosService";
import { ErrorMovimientoInventario, prepararMovimientoInventario } from "@/app/services/inventario/inventarioMovimientosService";
import { getOrdenCompraId } from "@/app/services/inventario/ordenCompraIdUtils";
import inventarioService, { type InventarioTipoMovimiento } from "@/app/services/inventarioService";
import { FLUJO_COMPRAS_PASOS, mensajeErrorComprasInventario } from "@/app/utils/inventarioComprasMensajes";
import type { ComprasPantalla } from "./useComprasPantalla";
import type { ComprobantesEntradaPantalla } from "./useComprobantesEntradaPantalla";
import type { StockKardexPantalla } from "./useStockKardexPantalla";

interface RegistroMovimientoOpciones {
    movimientoForm: MovimientoForm;
    setMovimientoForm: Dispatch<SetStateAction<MovimientoForm>>;
    tiposMovimientoEntradaActivos: InventarioTipoMovimiento[];
    compras: Pick<ComprasPantalla, 'ordenesCompra' | 'setOrdenesCompra'>;
    comprobantes: ComprobantesEntradaPantalla;
    stock: Pick<StockKardexPantalla, 'setStockActual' | 'setKardex'>;
}

/**
 * Relee las listas cuando el movimiento ya quedó registrado. Un fallo aquí no puede informarse como fallo del
 * registro: invitaría a repetirlo y duplicaría el kardex.
 */
async function releerTrasRegistrar(releer: () => Promise<void>): Promise<void> {
    try {
        await releer();
    }
    catch (error) {
        console.error('Movimiento registrado; no se pudieron actualizar las listas:', error);
    }
}

/** No bloquea el formulario: se reinicia al enviar y el avance se informa en un toast. */
export function useRegistroMovimientoPantalla({ movimientoForm, setMovimientoForm, tiposMovimientoEntradaActivos, compras, comprobantes, stock: existencias }: RegistroMovimientoOpciones) {
    const { ordenesCompra, setOrdenesCompra } = compras;
    const { setComprobantesEntradaMov, setComprobanteEntradaData, setComprobanteEntradaDoc, setComprobanteEntradaOpen, setReporteKardexRecepcionId, setReporteKardexOpen } = comprobantes;
    const { setStockActual, setKardex } = existencias;
    const [registrandoMovimientoIds, setRegistrandoMovimientoIds] = useState<Set<string>>(new Set());
    const registrarMovimiento = async (): Promise<void> => {
        let preparado: ReturnType<typeof prepararMovimientoInventario>;
        try {
            preparado = prepararMovimientoInventario(movimientoForm, tiposMovimientoEntradaActivos, ordenesCompra);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el movimiento.', error instanceof ErrorMovimientoInventario ? error.opciones : undefined);
            return;
        }
        const { cantidad, costoUnitario, tipoSeleccionado, esTraslado, esEntradaCompraPorTipo, motivoRegistro } = preparado;
        const claveMovimiento = movimientoForm.recepcionCompraId
            || movimientoForm.ordenCompraId
            || `${movimientoForm.sku.trim().toUpperCase()}::${movimientoForm.bodega.trim()}`;
        if (registrandoMovimientoIds.has(claveMovimiento)) {
            toast.info('Este movimiento ya se está registrando.');
            return;
        }
        // Se registra en segundo plano: reiniciamos el formulario YA (no esperamos la respuesta)
        // para que el usuario pueda seleccionar y registrar otro comprobante/movimiento de
        // inmediato, en vez de quedar bloqueado hasta que este termine (mismo patrón que
        // confirmar orden de compra / comprobante de entrada).
        setMovimientoForm((prev) => ({
            ...movimientoInicial,
            tipo: tipoSeleccionado.naturaleza,
            tipoMovimientoConfigId: prev.tipoMovimientoConfigId,
            bodega: prev.bodega,
        }));
        setRegistrandoMovimientoIds((prev) => new Set(prev).add(claveMovimiento));
        const toastId = toast.loading('Registrando movimiento en kardex...');
        try {
            if (esEntradaCompraPorTipo && movimientoForm.recepcionCompraId) {
                // Subproceso manual: el comprobante (recepción) ya existe en borrador; aquí se confirma para aplicar kardex+contable.
                const data = await movimientoDominio.registrarKardexRecepcionOrdenCompraDesdeFormulario(movimientoForm);
                setComprobanteEntradaData(data);
                setComprobanteEntradaDoc({
                    tipo: movimientoForm.documentoTipo.trim(),
                    numero: movimientoForm.documentoNumero.trim(),
                });
                setComprobanteEntradaOpen(true);
                setReporteKardexRecepcionId(movimientoForm.recepcionCompraId);
                setReporteKardexOpen(true);
                await releerTrasRegistrar(async () => {
                    const [stock, kardexActualizado, comprobantesActualizados] = await Promise.all([
                        inventarioService.stockActual(),
                        inventarioService.listarKardex({ limit: 100 }),
                        inventarioService.listarComprobantesEntradaMovimientos(),
                    ]);
                    setStockActual(stock);
                    setKardex(kardexActualizado);
                    setComprobantesEntradaMov(comprobantesActualizados);
                });
                const contable = data?.comprobanteContable;
                toast.update(toastId, {
                    render: contable?.numero
                        ? `Comprobante confirmado. Contable ${contable.tipo || 'COMPROBANTE_ENTRADA'} · ${contable.numero}. Kardex e inventario actualizados.`
                        : (data?.msg || 'Comprobante confirmado. Kardex y contabilidad actualizados.'),
                    type: 'success',
                    isLoading: false,
                    autoClose: 9000,
                });
                return;
            }
            if (tipoSeleccionado.naturaleza === 'ENTRADA' && movimientoForm.ordenCompraId) {
                const data = await movimientoDominio.registrarRecepcionOrdenCompraDesdeFormulario(movimientoForm, cantidad);
                setComprobanteEntradaData(data);
                setComprobanteEntradaDoc({
                    tipo: movimientoForm.documentoTipo.trim(),
                    numero: movimientoForm.documentoNumero.trim(),
                });
                setComprobanteEntradaOpen(true);
                setOrdenesCompra((prev) => prev.map((oc) => (getOrdenCompraId(oc) === getOrdenCompraId(data.orden) ? data.orden : oc)));
                await releerTrasRegistrar(async () => {
                    const [stock, kardexActualizado] = await Promise.all([
                        inventarioService.stockActual(),
                        inventarioService.listarKardex({ limit: 100 }),
                    ]);
                    setStockActual(stock);
                    setKardex(kardexActualizado);
                });
                toast.update(toastId, {
                    render: FLUJO_COMPRAS_PASOS.comprobanteOk(data.orden?.numeroOrden || 'OC', String(data.orden?.estado || 'actualizada'), true),
                    type: 'success',
                    isLoading: false,
                    autoClose: 9000,
                });
                return;
            }
            if (esTraslado) {
                const traslado = await movimientoDominio.registrarTrasladoDesdeFormulario(movimientoForm, cantidad, motivoRegistro);
                setKardex((prev) => [traslado.entrada, traslado.salida, ...prev].slice(0, 100));
                toast.update(toastId, {
                    render: 'Traslado registrado: salida en origen y entrada en destino (kardex + contable).',
                    type: 'success',
                    isLoading: false,
                    autoClose: 6000,
                });
            }
            else {
                const movimiento = await movimientoDominio.registrarMovimientoSimple(movimientoForm, cantidad, costoUnitario, motivoRegistro, tipoSeleccionado);
                setKardex((prev) => [movimiento, ...prev].slice(0, 100));
                toast.update(toastId, {
                    render: 'Movimiento registrado en kardex y comprobante contable.',
                    type: 'success',
                    isLoading: false,
                    autoClose: 6000,
                });
            }
            await releerTrasRegistrar(async () => {
                const [stock, comprobantesActualizados] = await Promise.all([
                    inventarioService.stockActual(),
                    inventarioService.listarComprobantesEntradaMovimientos(),
                ]);
                setStockActual(stock);
                setComprobantesEntradaMov(comprobantesActualizados);
            });
        }
        catch (error) {
            console.error('Error registrando movimiento:', error);
            toast.update(toastId, {
                render: mensajeErrorComprasInventario(error, 'No se pudo registrar el movimiento.'),
                type: 'error',
                isLoading: false,
                autoClose: 10000,
            });
        }
        finally {
            setRegistrandoMovimientoIds((prev) => {
                const next = new Set(prev);
                next.delete(claveMovimiento);
                return next;
            });
        }
    };
    const claveMovimientoActual = movimientoForm.recepcionCompraId
        || movimientoForm.ordenCompraId
        || `${String(movimientoForm.sku || '').trim().toUpperCase()}::${String(movimientoForm.bodega || '').trim()}`;
    const registrandoMovimientoActual = registrandoMovimientoIds.has(claveMovimientoActual);
    return { registrarMovimiento, registrandoMovimientoActual };
}
