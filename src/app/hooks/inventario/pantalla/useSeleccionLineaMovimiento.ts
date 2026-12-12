/** @module Rellena el formulario de movimiento desde una linea de comprobante de entrada o de orden de compra. */
import type { Dispatch, SetStateAction } from "react";
import * as inventarioCalculos from "@/app/services/inventario/inventarioCalculosService";
import { MovimientoForm, resolverMotivoPorTipo } from "@/app/services/inventario/inventarioFormulariosService";
import { resolverIdTipoEntradaCompra } from "@/app/services/inventario/inventarioTipoMovimientoKardex";
import { getOrdenCompraId } from "@/app/services/inventario/ordenCompraIdUtils";
import type { ComprobanteEntradaAjuste, InventarioMotivoMovimiento, InventarioOrdenCompra, InventarioTipoMovimiento } from "@/app/services/inventarioService";

interface SeleccionLineaOpciones {
    setMovimientoForm: Dispatch<SetStateAction<MovimientoForm>>;
    motivosMovimiento: InventarioMotivoMovimiento[];
    comprobantesEntradaMov: ComprobanteEntradaAjuste[];
    ordenesCompra: InventarioOrdenCompra[];
    tiposMovimientoEntradaActivos: InventarioTipoMovimiento[];
}

/** Sin peticiones: usa lo ya cargado. */
export function useSeleccionLineaMovimiento({ setMovimientoForm, motivosMovimiento, comprobantesEntradaMov, ordenesCompra, tiposMovimientoEntradaActivos }: SeleccionLineaOpciones) {
    const calcularCostoUnitarioOrdenCompra = (item: InventarioOrdenCompra['items'][number]) => inventarioCalculos.calcularCostoUnitarioOrdenCompra(item);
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
            : Number((item as typeof item & { cantidadRecibida?: number }).cantidadRecibida || 0) || Number(item.cantidadOrdenada || 0);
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
    return {
        seleccionarLineaComprobanteSalida,
        seleccionarLineaComprobanteEntradaCompra,
        seleccionarLineaOrdenCompraMovimiento,
    };
}
