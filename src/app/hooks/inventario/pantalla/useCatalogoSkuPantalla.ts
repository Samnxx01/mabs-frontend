/** @module Estado del catalogo de SKU: activos, inactivos, codigos registrados, dialogos y formulario. */
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { normalizarCodigoBarrasAlfanumerico } from "@/app/services/inventario/inventarioBarcodeService";
import { skuFormInicial } from "@/app/services/inventario/inventarioFormulariosService";
import productosService, { type BackendProducto } from "@/app/services/productosService";
import type { SkuForm } from "@/app/types/inventarioProductosPresentacion";

/** `repartirSkus` separa activos e inactivos a partir de la lista de productos con SKU. */
export function useCatalogoSkuPantalla() {
    const [productosSku, setProductosSku] = useState<BackendProducto[]>([]);
    const [skusInactivos, setSkusInactivos] = useState<BackendProducto[]>([]);
    const [skuModalOpen, setSkuModalOpen] = useState(false);
    const [skuCatalogoOpen, setSkuCatalogoOpen] = useState(false);
    const [filtroEscaner, setFiltroEscaner] = useState('');
    const [codigoEscaneadoDetalle, setCodigoEscaneadoDetalle] = useState<string | null>(null);
    const [codigosRegistrados, setCodigosRegistrados] = useState<Set<string>>(new Set());
    const [skuEditandoId, setSkuEditandoId] = useState<string | null>(null);
    const [skuForm, setSkuForm] = useState<SkuForm>(skuFormInicial);
    const repartirSkus = (lista: BackendProducto[]): void => {
        const conSku = lista.filter((producto) => Boolean(producto.sku));
        const esActivo = (producto: BackendProducto): boolean => producto.estadoProducto !== false && String(producto.estadoCatalogo || '').toUpperCase() === 'ACTIVO';
        setProductosSku(conSku.filter(esActivo));
        setSkusInactivos(conSku.filter((producto) => !esActivo(producto)));
    };
    const skuOptions = useMemo(() => productosSku
        .filter((producto) => producto.sku)
        .sort((a, b) => String(a.sku).localeCompare(String(b.sku))), [productosSku]);
    const codigosBarrasExistentes = useMemo(() => productosSku
        .map((producto) => normalizarCodigoBarrasAlfanumerico(String(producto.codigoBarras || '')))
        .filter(Boolean), [productosSku]);
    const refrescarCatalogoSku = async (): Promise<void> => {
        const [nuevos, registrados] = await Promise.all([
            productosService.listarProductosAdmin({ resumenInventario: true }),
            productosService.listarCodigosBarrasRegistrados(),
        ]);
        repartirSkus(nuevos);
        setCodigosRegistrados(registrados);
        toast.success('Lista de SKUs actualizada.');
    };
    return {
        productosSku,
        setProductosSku,
        skusInactivos,
        setSkusInactivos,
        skuModalOpen,
        setSkuModalOpen,
        skuCatalogoOpen,
        setSkuCatalogoOpen,
        filtroEscaner,
        setFiltroEscaner,
        codigoEscaneadoDetalle,
        setCodigoEscaneadoDetalle,
        codigosRegistrados,
        setCodigosRegistrados,
        skuEditandoId,
        setSkuEditandoId,
        skuForm,
        setSkuForm,
        repartirSkus,
        skuOptions,
        codigosBarrasExistentes,
        refrescarCatalogoSku,
    };
}

/** Estado del catalogo que comparten los hooks de SKU. */
export type CatalogoSkuPantalla = ReturnType<typeof useCatalogoSkuPantalla>;
