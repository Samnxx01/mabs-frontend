/** @module Proveedores y ordenes de compra de la pantalla de Inventario: listas, dialogos y cambios locales. */
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import type { MovimientoForm } from "@/app/services/inventario/inventarioFormulariosService";
import * as inventarioCatalogos from '@/app/services/inventario/inventarioCatalogosFormService';
import { getOrdenCompraId } from "@/app/services/inventario/ordenCompraIdUtils";
import inventarioService, { type InventarioOrdenCompra, type InventarioProveedor } from "@/app/services/inventarioService";
import type { InventarioProveedorDraft } from "@/app/types/inventarioProductosPresentacion";
import type { ComprobantesEntradaPantalla } from "./useComprobantesEntradaPantalla";
import type { StockKardexPantalla } from "./useStockKardexPantalla";

interface ComprasPantallaOpciones {
    setSaving: Dispatch<SetStateAction<boolean>>;
    setMovimientoForm: Dispatch<SetStateAction<MovimientoForm>>;
    setStockActual: StockKardexPantalla['setStockActual'];
    setKardex: StockKardexPantalla['setKardex'];
    setComprobantesEntradaMov: ComprobantesEntradaPantalla['setComprobantesEntradaMov'];
}

/** Incluye las recargas conjuntas con stock, kardex y comprobantes tras un cambio en compras. */
export function useComprasPantalla({ setSaving, setMovimientoForm, setStockActual, setKardex, setComprobantesEntradaMov }: ComprasPantallaOpciones) {
    const [proveedoresCompra, setProveedoresCompra] = useState<InventarioProveedor[]>([]);
    const [proveedorModalOpen, setProveedorModalOpen] = useState(false);
    const [ordenCompraModalOpen, setOrdenCompraModalOpen] = useState(false);
    const [ordenEditando, setOrdenEditando] = useState<InventarioOrdenCompra | null>(null);
    const [ordenesCompra, setOrdenesCompra] = useState<InventarioOrdenCompra[]>([]);
    const handleOrdenCompraModalChange = (nextOpen: boolean): void => {
        setOrdenCompraModalOpen(nextOpen);
        if (!nextOpen)
            setOrdenEditando(null);
    };
    const abrirNuevaOrdenCompra = (): void => {
        setOrdenEditando(null);
        setOrdenCompraModalOpen(true);
    };
    const abrirEditarOrdenCompra = async (oc: InventarioOrdenCompra): Promise<void> => {
        const id = getOrdenCompraId(oc);
        if (!id) {
            toast.error('No se identificó la orden de compra.');
            return;
        }
        try {
            setSaving(true);
            const completa = await inventarioService.obtenerOrdenCompra(id);
            setOrdenEditando(completa);
            setOrdenCompraModalOpen(true);
        }
        catch (error) {
            console.error('Error cargando orden para editar:', error);
            setOrdenEditando(oc);
            setOrdenCompraModalOpen(true);
            toast.warning('Se abrió con datos del listado. Si faltan campos, recargue e intente de nuevo.');
        }
        finally {
            setSaving(false);
        }
    };
    const refreshOrdenesCompra = async (): Promise<void> => {
        const [ordenes, stock, kardexActualizado] = await Promise.all([
            inventarioService.listarOrdenesCompraCompletas(),
            inventarioService.stockActual(),
            inventarioService.listarKardex({ limit: 50 }),
        ]);
        setOrdenesCompra(ordenes);
        setStockActual(stock);
        setKardex(kardexActualizado);
    };
    const sincronizarTrasCambioComprobante = async (recepcionId: string): Promise<void> => {
        try {
            const [ordenes, comprobantes, stock, kardexActualizado] = await Promise.all([
                inventarioService.listarOrdenesCompraCompletas(),
                inventarioService.listarComprobantesEntradaMovimientos(),
                inventarioService.stockActual(),
                inventarioService.listarKardex({ limit: 50 }),
            ]);
            setOrdenesCompra(ordenes);
            setComprobantesEntradaMov(comprobantes);
            setStockActual(stock);
            setKardex(kardexActualizado);
            setMovimientoForm((prev) => (prev.recepcionCompraId === recepcionId
                ? { ...prev, recepcionCompraId: '', recepcionLineaKey: '', sku: '', bodega: '', cantidad: '', costoUnitario: '' }
                : prev));
        }
        catch (error) {
            console.error('Error sincronizando datos tras anular/regenerar comprobante:', error);
        }
    };
    const onOrdenEliminada = (id: string): void => {
        setOrdenesCompra((prev) => prev.filter((oc) => getOrdenCompraId(oc) !== id));
    };
    const onOrdenCreada = (orden: InventarioOrdenCompra): void => {
        setOrdenesCompra((prev) => [orden, ...prev]);
    };
    const onOrdenActualizadaEnPadre = (orden: InventarioOrdenCompra): void => {
        setOrdenesCompra((prev) => prev.map((oc) => (getOrdenCompraId(oc) === getOrdenCompraId(orden) ? orden : oc)));
    };
    const guardarProveedorCompra = async (draft: InventarioProveedorDraft): Promise<void> => {
        let preparado: ReturnType<typeof inventarioCatalogos.prepararProveedorCompra>;
        try {
            preparado = inventarioCatalogos.prepararProveedorCompra(draft);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            const created = await inventarioService.crearProveedorCompra(preparado);
            setProveedoresCompra((prev) => [...prev, created].sort((a, b) => a.nombre.localeCompare(b.nombre)));
            setProveedorModalOpen(false);
            toast.success('Proveedor registrado.');
        }
        catch (error) {
            console.error('Error creando proveedor:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo registrar el proveedor.');
        }
        finally {
            setSaving(false);
        }
    };
    const onProveedorActualizado = (proveedor: InventarioProveedor): void => {
        const id = String(proveedor._id || proveedor.iud || '');
        setProveedoresCompra((prev) => prev
            .map((item) => String(item._id || item.iud || '') === id ? proveedor : item)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
    };
    const onProveedorEliminado = (id: string): void => {
        setProveedoresCompra((prev) => prev.filter((item) => String(item._id || item.iud || '') !== id));
    };
    return {
        proveedoresCompra,
        setProveedoresCompra,
        proveedorModalOpen,
        setProveedorModalOpen,
        ordenCompraModalOpen,
        ordenEditando,
        ordenesCompra,
        setOrdenesCompra,
        handleOrdenCompraModalChange,
        abrirNuevaOrdenCompra,
        abrirEditarOrdenCompra,
        refreshOrdenesCompra,
        sincronizarTrasCambioComprobante,
        onOrdenEliminada,
        onOrdenCreada,
        onOrdenActualizadaEnPadre,
        guardarProveedorCompra,
        onProveedorActualizado,
        onProveedorEliminado,
    };
}

/** Estado de compras que comparten los demas hooks de la pantalla. */
export type ComprasPantalla = ReturnType<typeof useComprasPantalla>;
