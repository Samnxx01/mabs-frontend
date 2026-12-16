import * as inventarioCatalogos from '@/app/services/inventario/inventarioCatalogosFormService';
import { MovimientoForm, ajusteInicial, movimientoInicial, resolverMotivoPorTipo } from "@/app/services/inventario/inventarioFormulariosService";
import * as movimientoDominio from "@/app/services/inventario/inventarioMovimientosService";
import { ErrorMovimientoInventario, prepararMovimientoInventario } from "@/app/services/inventario/inventarioMovimientosService";
import { resolverIdTipoEntradaCompra } from "@/app/services/inventario/inventarioTipoMovimientoKardex";
import { getOrdenCompraId } from "@/app/services/inventario/ordenCompraIdUtils";
import inventarioService, { type AjusteInventario, type AjustePayload, type ComprobanteEntradaAjuste, type EstadoAjuste, type InventarioMotivoMovimiento, type InventarioMovimiento, type InventarioOrdenCompra, type InventarioTipoMovimiento, type RecepcionOrdenCompraResponse, type StockActualItem, getAjusteInventarioId } from "@/app/services/inventarioService";
import type { DocumentoSoporte } from "@/app/types/inventarioProductosPresentacion";
import { FLUJO_COMPRAS_PASOS, mensajeErrorComprasInventario } from "@/app/utils/inventarioComprasMensajes";
import { useRef, useState } from "react";
import { toast } from "react-toastify";
import type { Dispatch, SetStateAction } from 'react';

interface Options {
    setMovimientoForm: Dispatch<SetStateAction<MovimientoForm>>;
    tiposMovimientoEntradaActivos: InventarioTipoMovimiento[];
    motivosMovimiento: InventarioMotivoMovimiento[];
    ordenesCompra: InventarioOrdenCompra[];
    calcularCostoUnitarioOrdenCompra: (item: InventarioOrdenCompra["items"][number]) => number;
    movimientoForm: MovimientoForm;
    setStockActual: Dispatch<SetStateAction<StockActualItem[]>>;
    setKardex: (filas: InventarioMovimiento[] | ((previas: InventarioMovimiento[]) => InventarioMovimiento[]), filtro?: { sku?: string; bodega?: string; }) => void;
    setOrdenesCompra: Dispatch<SetStateAction<InventarioOrdenCompra[]>>;
    setSaving: Dispatch<SetStateAction<boolean>>;
    setAjustes: Dispatch<SetStateAction<AjusteInventario[]>>;
    refreshAjustes: (estado?: EstadoAjuste | "") => Promise<void>;
}

/** Coordina movimientos, comprobantes y solicitudes de ajuste sin alterar sus contratos. */
export function useInventarioMovimientos({ setMovimientoForm, tiposMovimientoEntradaActivos, motivosMovimiento, ordenesCompra, calcularCostoUnitarioOrdenCompra, movimientoForm, setStockActual, setKardex, setOrdenesCompra, setSaving, setAjustes, refreshAjustes }: Options) {

    const movimientosEnCurso = useRef(new Set<string>());
    const comprobantesEnCurso = useRef(new Set<string>());
    const [registrandoMovimientoIds, setRegistrandoMovimientoIds] = useState<Set<string>>(new Set());

    const [ajusteForm, setAjusteForm] = useState<AjustePayload>(ajusteInicial);

    const [ajusteFiltro, setAjusteFiltro] = useState<EstadoAjuste | ''>('');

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
        if (comprobantesEnCurso.current.has(id)) {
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
        comprobantesEnCurso.current.add(id);
        setConfirmandoComprobanteIds((prev) => new Set(prev).add(id));
        const toastId = toast.loading(`Confirmando comprobante ${numeroLegible}...`);
        try {
            // Solo confirma el comprobante (comprobante contable). El kardex físico es un
            // subproceso aparte: se registra con el botón "Registrar en kardex" del formulario
            // de movimiento (endpoint /kardex, no este /confirmar).
            const data = await inventarioService.confirmarRecepcionOrdenCompra(id);
            const comprobantesActualizados = await inventarioService.listarComprobantesEntradaMovimientos();
            setComprobantesEntradaMov(comprobantesActualizados);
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
            comprobantesEnCurso.current.delete(id);
            setConfirmandoComprobanteIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        }
    };

    const seleccionarLineaComprobanteSalida = (recepcionCompraId: string, lineaKey: string): void => {
        const comprobante = comprobantesEntradaMov.find((c) => c.recepcionId === recepcionCompraId);
        const linea = comprobante?.items.find((item) => (item.lineaKey || `${item.sku}::${item.bodega}`) === lineaKey);
        const doc = comprobante?.documentoSoporte;
        if (!comprobante || !linea) {
            setMovimientoForm((prev) => ({
                ...prev,
                recepcionCompraId,
                recepcionLineaKey: lineaKey,
                sku: '',
                bodega: '',
                cantidad: '',
                costoUnitario: '',
                documentoTipo: doc?.tipo || 'RECEPCION_OC',
                documentoNumero: doc?.numero || comprobante?.numeroRecepcion || '',
            }));
            return;
        }
        const disponible = Number(linea.disponibleKardex || 0);
        setMovimientoForm((prev) => ({
            ...prev,
            recepcionCompraId,
            recepcionLineaKey: lineaKey,
            sku: linea.sku,
            bodega: linea.bodega,
            cantidad: disponible > 0 ? String(disponible) : '',
            costoUnitario: String(linea.costoPromedioKardex ?? linea.costoUnitario ?? ''),
            documentoTipo: doc?.tipo || 'RECEPCION_OC',
            documentoNumero: doc?.numero || comprobante.numeroRecepcion,
        }));
    };

    const seleccionarLineaComprobanteEntradaCompra = (recepcionCompraId: string, lineaKey: string): void => {
        const comprobante = comprobantesEntradaMov.find((c) => c.recepcionId === recepcionCompraId);
        const linea = comprobante?.items.find((item) => (item.lineaKey || `${item.sku}::${item.bodega}`) === lineaKey);
        const doc = comprobante?.documentoSoporte;
        const tipoEntradaCompraId = resolverIdTipoEntradaCompra(tiposMovimientoEntradaActivos);
        if (!comprobante || !linea) {
            setMovimientoForm((prev) => ({
                ...prev,
                ordenCompraId: '',
                ordenCompraItemIndex: '',
                recepcionCompraId,
                recepcionLineaKey: lineaKey,
                sku: '',
                bodega: '',
                cantidad: '',
                costoUnitario: '',
                motivo: resolverMotivoPorTipo(motivosMovimiento, tipoEntradaCompraId || prev.tipoMovimientoConfigId),
                tipo: 'ENTRADA',
                tipoMovimientoConfigId: tipoEntradaCompraId || prev.tipoMovimientoConfigId,
                documentoTipo: doc?.tipo || 'RECEPCION_OC',
                documentoNumero: doc?.numero || comprobante?.numeroRecepcion || '',
            }));
            return;
        }
        setMovimientoForm((prev) => ({
            ...prev,
            ordenCompraId: '',
            ordenCompraItemIndex: '',
            recepcionCompraId,
            recepcionLineaKey: lineaKey,
            tipo: 'ENTRADA',
            tipoMovimientoConfigId: tipoEntradaCompraId || prev.tipoMovimientoConfigId,
            sku: linea.sku,
            bodega: linea.bodega,
            cantidad: String(Number(linea.cantidadRecibida || 0) || ''),
            costoUnitario: String(linea.costoUnitario ?? ''),
            motivo: resolverMotivoPorTipo(motivosMovimiento, tipoEntradaCompraId || prev.tipoMovimientoConfigId),
            documentoTipo: doc?.tipo || 'RECEPCION_OC',
            documentoNumero: doc?.numero || comprobante.numeroRecepcion,
        }));
    };

    const seleccionarLineaOrdenCompraMovimiento = (ordenCompraId: string, itemIndexText: string): void => {
        const orden = ordenesCompra.find((oc) => getOrdenCompraId(oc) === ordenCompraId);
        const itemIndex = Number(itemIndexText);
        const item = orden?.items?.[itemIndex];
        const documentoNumero = orden?.numeroRemision?.trim() || orden?.numeroFacturaElectronico?.trim() || orden?.numeroOrden || '';
        if (!orden || !item || !Number.isInteger(itemIndex)) {
            setMovimientoForm((prev) => ({
                ...prev,
                ordenCompraId,
                ordenCompraItemIndex: itemIndexText,
                sku: '',
                bodega: '',
                cantidad: '',
                costoUnitario: '',
                motivo: resolverMotivoPorTipo(motivosMovimiento, prev.tipoMovimientoConfigId),
                documentoTipo: 'RECEPCION_OC',
                documentoNumero,
            }));
            return;
        }
        const pendiente = Math.max(0, Number(item.cantidadOrdenada || 0) - Number(item.cantidadRecibida || 0));
        const cantidadReferencia = pendiente > 0
            ? pendiente
            : Number((item as any).cantidadRecibida || 0) || Number(item.cantidadOrdenada || 0);
        const costoUnitarioCalculado = calcularCostoUnitarioOrdenCompra(item);
        setMovimientoForm((prev) => ({
            ...prev,
            ordenCompraId,
            ordenCompraItemIndex: itemIndexText,
            tipo: 'ENTRADA',
            sku: item.sku,
            bodega: item.bodega,
            cantidad: cantidadReferencia > 0 ? String(cantidadReferencia) : '',
            costoUnitario: String(costoUnitarioCalculado),
            motivo: resolverMotivoPorTipo(motivosMovimiento, prev.tipoMovimientoConfigId),
            documentoTipo: 'RECEPCION_OC',
            documentoNumero,
        }));
    };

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
        if (movimientosEnCurso.current.has(claveMovimiento)) {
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
        movimientosEnCurso.current.add(claveMovimiento);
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
                const [stock, kardexActualizado, comprobantesActualizados] = await Promise.all([
                    inventarioService.stockActual(),
                    inventarioService.listarKardex({ limit: 100 }),
                    inventarioService.listarComprobantesEntradaMovimientos(),
                ]);
                setStockActual(stock);
                setKardex(kardexActualizado);
                setComprobantesEntradaMov(comprobantesActualizados);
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
                const [stock, kardexActualizado] = await Promise.all([
                    inventarioService.stockActual(),
                    inventarioService.listarKardex({ limit: 100 }),
                ]);
                setStockActual(stock);
                setKardex(kardexActualizado);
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
            const [stock, comprobantesActualizados] = await Promise.all([
                inventarioService.stockActual(),
                inventarioService.listarComprobantesEntradaMovimientos(),
            ]);
            setStockActual(stock);
            setComprobantesEntradaMov(comprobantesActualizados);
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
            movimientosEnCurso.current.delete(claveMovimiento);
            setRegistrandoMovimientoIds((prev) => {
                const next = new Set(prev);
                next.delete(claveMovimiento);
                return next;
            });
        }
    };

    const solicitarAjuste = async (): Promise<void> => {
        let preparado: ReturnType<typeof inventarioCatalogos.prepararSolicitudAjuste>;
        try {
            preparado = inventarioCatalogos.prepararSolicitudAjuste(ajusteForm);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            const { data: created, msg } = await inventarioService.solicitarAjuste(preparado);
            setAjustes((prev) => [created, ...prev]);
            void refreshAjustes();
            setAjusteForm(ajusteInicial);
            toast.success(msg || 'Solicitud enviada. Queda en espera de aprobación.');
        }
        catch (error) {
            console.error('Error solicitando ajuste:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo solicitar el ajuste.');
        }
        finally {
            setSaving(false);
        }
    };

    const cambiarEstadoAjuste = async (ajuste: AjusteInventario, accion: 'aprobar' | 'rechazar'): Promise<void> => {
        const ajusteId = getAjusteInventarioId(ajuste);
        if (!ajusteId) {
            toast.error('No se pudo identificar el ajuste. Recargue la lista e intente de nuevo.');
            return;
        }
        try {
            setSaving(true);
            const resultado = accion === 'aprobar'
                ? await inventarioService.aprobarAjuste(ajusteId)
                : await inventarioService.rechazarAjuste(ajusteId, 'Rechazado desde panel de inventario');
            setAjustes((prev) => prev.map((item) => (getAjusteInventarioId(item) === ajusteId ? resultado.data : item)));
            void refreshAjustes();
            const [stock, comprobantesActualizados] = await Promise.all([
                inventarioService.stockActual(),
                inventarioService.listarComprobantesEntradaMovimientos(),
            ]);
            setStockActual(stock);
            setComprobantesEntradaMov(comprobantesActualizados);
            toast.success(resultado.msg
                || (accion === 'aprobar' ? 'Ajuste aprobado y movimiento registrado en kardex.' : 'Ajuste rechazado correctamente.'));
        }
        catch (error) {
            console.error('Error cambiando ajuste:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo actualizar el ajuste.');
        }
        finally {
            setSaving(false);
        }
    };

    const claveMovimientoActual = movimientoForm.recepcionCompraId
        || movimientoForm.ordenCompraId
        || `${String(movimientoForm.sku || '').trim().toUpperCase()}::${String(movimientoForm.bodega || '').trim()}`;

    const registrandoMovimientoActual = registrandoMovimientoIds.has(claveMovimientoActual);
    return {
        ajusteForm,
        setAjusteForm,
        ajusteFiltro,
        setAjusteFiltro,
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
        seleccionarLineaComprobanteSalida,
        seleccionarLineaComprobanteEntradaCompra,
        seleccionarLineaOrdenCompraMovimiento,
        registrarMovimiento,
        solicitarAjuste,
        cambiarEstadoAjuste,
        registrandoMovimientoActual
    };
}
