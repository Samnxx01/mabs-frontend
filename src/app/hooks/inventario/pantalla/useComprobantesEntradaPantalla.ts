/** @module Comprobantes de entrada de compras: listado, confirmacion contable y los dialogos que los muestran. */
import { useState } from "react";
import { toast } from "react-toastify";
import inventarioService, { type ComprobanteEntradaAjuste, type RecepcionOrdenCompraResponse } from "@/app/services/inventarioService";
import type { DocumentoSoporte } from "@/app/types/inventarioProductosPresentacion";
import { mensajeErrorComprasInventario } from "@/app/utils/inventarioComprasMensajes";

/** Confirmar un comprobante no registra el kardex: eso se hace desde el formulario de movimiento. */
export function useComprobantesEntradaPantalla() {
    const [comprobantesEntradaMov, setComprobantesEntradaMov] = useState<ComprobanteEntradaAjuste[]>([]);
    const [comprobanteVistaOpen, setComprobanteVistaOpen] = useState(false);
    const [comprobanteVistaId, setComprobanteVistaId] = useState<string | null>(null);
    const [reporteKardexOpen, setReporteKardexOpen] = useState(false);
    const [reporteKardexRecepcionId, setReporteKardexRecepcionId] = useState<string | null>(null);
    const [comprobanteEntradaOpen, setComprobanteEntradaOpen] = useState(false);
    const [comprobanteEntradaData, setComprobanteEntradaData] = useState<RecepcionOrdenCompraResponse | null>(null);
    const [comprobanteEntradaDoc, setComprobanteEntradaDoc] = useState<DocumentoSoporte | null>(null);
    const [confirmandoComprobanteIds, setConfirmandoComprobanteIds] = useState<Set<string>>(new Set());
    const recargarComprobantesEntrada = async (): Promise<void> => {
        try {
            const data = await inventarioService.listarComprobantesEntradaMovimientos();
            setComprobantesEntradaMov(data);
            toast.success('Lista de comprobantes actualizada.');
        }
        catch (error) {
            console.error('Error recargando comprobantes:', error);
            toast.error('No se pudieron cargar los comprobantes de entrada.');
        }
    };
    const confirmarComprobanteMovimiento = async (recepcionId: string): Promise<void> => {
        const id = String(recepcionId || '').trim();
        if (!id) {
            toast.error('Selecciona un comprobante de entrada.');
            return;
        }
        if (confirmandoComprobanteIds.has(id)) {
            toast.info('Este comprobante ya se está confirmando.');
            return;
        }
        // Número legible (REC-000010) para los toasts — el id es un ObjectId interno, no algo
        // que el usuario reconozca. Se toma del listado ya cargado; si no está ahí (o cambia al
        // confirmar), se reemplaza por el que devuelva el propio backend.
        const numeroLegible = comprobantesEntradaMov.find((c) => c.recepcionId === id)?.numeroRecepcion || id;
        // Confirmar asigna el comprobante contable (secuencia propia compartida entre TODOS los
        // comprobantes) — si hay otra confirmación en curso puede tardar un momento en tomar su
        // turno. Cerramos el modal ya y avisamos por toast al terminar, en vez de dejar al
        // usuario bloqueado esperando: así puede abrir y confirmar otro comprobante mientras
        // este sigue en segundo plano (mismo patrón que confirmar orden de compra).
        setComprobanteVistaOpen(false);
        setConfirmandoComprobanteIds((prev) => new Set(prev).add(id));
        const toastId = toast.loading(`Confirmando comprobante ${numeroLegible}...`);
        try {
            // Solo confirma el comprobante (comprobante contable). El kardex físico es un
            // subproceso aparte: se registra con el botón "Registrar en kardex" del formulario
            // de movimiento (endpoint /kardex, no este /confirmar).
            const data = await inventarioService.confirmarRecepcionOrdenCompra(id);
            // Ya quedó confirmado: si falla la relectura de la lista no se anuncia que la confirmación falló.
            try {
                setComprobantesEntradaMov(await inventarioService.listarComprobantesEntradaMovimientos());
            }
            catch (error) {
                console.error('Comprobante confirmado; no se pudo actualizar la lista:', error);
            }
            const numeroConfirmado = data?.recepcion?.numeroRecepcion || numeroLegible;
            const contable = data?.comprobanteContable;
            toast.update(toastId, {
                render: contable?.numero
                    ? `Comprobante ${numeroConfirmado} confirmado. Contable ${contable.tipo || 'COMPROBANTE_ENTRADA'} - ${contable.numero}. Registra la entrada física en kardex desde Movimientos.`
                    : (data?.msg || `Comprobante ${numeroConfirmado} confirmado. Registra la entrada física en kardex desde Movimientos.`),
                type: 'success',
                isLoading: false,
                autoClose: 9000,
            });
        }
        catch (error) {
            console.error('Error confirmando comprobante desde movimientos:', error);
            toast.update(toastId, {
                render: mensajeErrorComprasInventario(error, `No se pudo confirmar el comprobante ${numeroLegible}.`),
                type: 'error',
                isLoading: false,
                autoClose: 10000,
            });
        }
        finally {
            setConfirmandoComprobanteIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        }
    };
    return {
        comprobantesEntradaMov,
        setComprobantesEntradaMov,
        comprobanteVistaOpen,
        setComprobanteVistaOpen,
        comprobanteVistaId,
        setComprobanteVistaId,
        reporteKardexOpen,
        setReporteKardexOpen,
        reporteKardexRecepcionId,
        setReporteKardexRecepcionId,
        comprobanteEntradaOpen,
        setComprobanteEntradaOpen,
        comprobanteEntradaData,
        setComprobanteEntradaData,
        comprobanteEntradaDoc,
        setComprobanteEntradaDoc,
        confirmandoComprobanteIds,
        recargarComprobantesEntrada,
        confirmarComprobanteMovimiento,
    };
}

/** Estado de comprobantes que comparten los demas hooks de la pantalla. */
export type ComprobantesEntradaPantalla = ReturnType<typeof useComprobantesEntradaPantalla>;
