/** @module Cambios de campos del formulario de producto: SKU de origen, colores y reglas contables y de venta. */
import type { Dispatch, SetStateAction } from "react";
import { ProductRow, resolverCodigoTipoProducto } from "@/app/services/admin/gestionProductosDatosService";
import * as productoReglas from "@/app/services/admin/gestionProductosReglasService";
import type { BackendTipoProducto } from "@/app/services/productosService";
import type { ReglaContable } from "@/app/services/reglasContablesService";
import type { ReglaVenta } from "@/app/services/reglasVentasService";

interface CamposFormularioProductoOpciones {
    form: ProductRow;
    setForm: Dispatch<SetStateAction<ProductRow>>;
    productosCatalogo: ProductRow[];
    tiposProducto: BackendTipoProducto[];
    reglasContables: ReglaContable[];
    reglasVentas: ReglaVenta[];
}

/** Acciones que modifican el formulario sin llamar al backend. */
export function useCamposFormularioProducto({ form, setForm, productosCatalogo, tiposProducto, reglasContables, reglasVentas }: CamposFormularioProductoOpciones) {
    const reglasMasivasProducto = (categoriaId = '') => productoReglas.reglasMasivasProducto(reglasContables, categoriaId);
    const syncColoresPermitidos = (cantidad: number, coloresActuales: ProductRow['coloresPermitidos'] = form.coloresPermitidos) => productoReglas.syncColoresPermitidos(cantidad, coloresActuales);
    const onSelectProductSku = (value: string): void => {
        const producto = productosCatalogo.find((item) => item.sku === value);
        if (!producto) {
            setForm((prev) => ({ ...prev, sku: value }));
            return;
        }
        setForm((prev) => ({
            ...prev,
            sku: producto.sku,
            productoOrigenId: producto.id,
            manejaVentas: true,
            nombre: producto.nombre,
            categoriaId: producto.categoriaId,
            categoria: producto.categoria,
            subcategoriaId: producto.subcategoriaId,
            subcategoria: producto.subcategoria,
            tipo: resolverCodigoTipoProducto(producto.tipo, tiposProducto),
            moneda: producto.moneda,
            monedaId: producto.monedaId,
            precio: producto.precio,
            unidadMedida: producto.unidadMedida,
            stockMinimo: producto.stockMinimo,
            cantidadColoresRender: producto.cantidadColoresRender,
            coloresPermitidos: syncColoresPermitidos(producto.cantidadColoresRender, producto.coloresPermitidos),
            reglasContables: producto.reglasContables.length ? producto.reglasContables : reglasMasivasProducto(producto.categoriaId),
            reglasVentas: producto.reglasVentas,
            descripcion: producto.descripcion,
            descripcionCorta: producto.descripcionCorta,
            imagen: producto.imagen,
            publicado: producto.publicado,
            destacado: producto.destacado,
            afectaInventario: producto.afectaInventario,
            estadoCatalogo: producto.estadoCatalogo,
        }));
    };
    const onCantidadColoresChange = (cantidad: number): void => {
        setForm((prev) => ({
            ...prev,
            cantidadColoresRender: cantidad,
            coloresPermitidos: syncColoresPermitidos(cantidad, prev.coloresPermitidos),
        }));
    };
    const onColorPermitidoChange = (index: number, field: 'nombre' | 'valor', value: string): void => {
        setForm((prev) => ({
            ...prev,
            coloresPermitidos: prev.coloresPermitidos.map((color, colorIndex) => (colorIndex === index ? { ...color, [field]: value } : color)),
        }));
    };
    const onReglaContableChange = (codigo: string, checked: boolean): void => {
        setForm((prev) => {
            const codigoNorm = codigo.trim().toUpperCase();
            const sinRegla = prev.reglasContables.filter((regla) => regla.codigo !== codigoNorm);
            return {
                ...prev,
                reglasContables: checked ? [...sinRegla, { codigo: codigoNorm, aplica: true }] : sinRegla,
            };
        });
    };
    const onReglaVentaChange = (codigo: string, checked: boolean): void => {
        setForm((prev) => {
            const codigoNorm = codigo.trim().toUpperCase();
            const sinRegla = prev.reglasVentas.filter((regla) => regla.codigo !== codigoNorm);
            if (!checked) {
                return { ...prev, reglasVentas: sinRegla };
            }
            const catalogo = reglasVentas.find((regla) => String(regla.codigo || '').toUpperCase() === codigoNorm);
            const existente = prev.reglasVentas.find((regla) => regla.codigo === codigoNorm);
            return {
                ...prev,
                reglasVentas: [
                    ...sinRegla,
                    {
                        codigo: codigoNorm,
                        aplica: true,
                        reglaVentaId: catalogo?.iud || catalogo?._id || null,
                        valor: Number.isFinite(Number(existente?.valor)) ? Number(existente?.valor) : undefined,
                    },
                ],
            };
        });
    };
    const onReglaVentaValorChange = (codigo: string, raw: string): void => {
        const codigoNorm = codigo.trim().toUpperCase();
        const parsed = Number(raw);
        if (raw.trim() !== '' && !Number.isFinite(parsed))
            return;
        setForm((prev) => ({
            ...prev,
            reglasVentas: prev.reglasVentas.map((regla) => (regla.codigo === codigoNorm
                ? { ...regla, valor: raw.trim() === '' ? undefined : parsed }
                : regla)),
        }));
    };
    return {
        reglasMasivasProducto,
        syncColoresPermitidos,
        onSelectProductSku,
        onCantidadColoresChange,
        onColorPermitidoChange,
        onReglaContableChange,
        onReglaVentaChange,
        onReglaVentaValorChange,
    };
}
