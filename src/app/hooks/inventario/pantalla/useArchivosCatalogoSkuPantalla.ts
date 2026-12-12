/** @module Exportacion e importacion del catalogo de SKU por archivo (Excel o JSON). */
import { toast } from "react-toastify";
import { getProductoId } from "@/app/services/inventario/inventarioBarcodeService";
import productosService, { type BackendProducto } from "@/app/services/productosService";
import type { CatalogoSkuPantalla } from "./useCatalogoSkuPantalla";

/** Tras importar con inserciones recarga el catalogo y los codigos registrados. */
export function useArchivosCatalogoSkuPantalla(catalogo: CatalogoSkuPantalla) {
    const { repartirSkus, setCodigosRegistrados } = catalogo;
    const exportarCatalogoExcel = async ({ tipo, productos, }: {
        tipo?: string;
        productos: BackendProducto[];
    }): Promise<void> => {
        const productoIds = productos.map((producto) => getProductoId(producto)).filter(Boolean);
        try {
            await productosService.exportarProductosExcel({ tipo, productoIds });
            toast.success(productoIds.length > 0
                ? `${productoIds.length} producto(s) seleccionado(s) exportado(s).`
                : 'Plantilla de importacion exportada correctamente.');
        }
        catch (error: unknown) {
            toast.error((error as { message?: string } | null)?.message || 'No se pudo exportar el catalogo.');
        }
    };
    const importarCatalogoExcel = async (file: File): Promise<{
        total: number;
        insertados: number;
        errores: {
            fila: number;
            error: string;
        }[];
    }> => {
        const esJson = /\.json$/i.test(file.name) || file.type === 'application/json';
        const formatoLabel = esJson ? 'JSON' : 'Excel';
        const toastId = toast.info(`Importando archivo ${formatoLabel} (${file.name})...`, { autoClose: false });
        try {
            const result = await productosService.importarProductosExcel(file);
            if (result.insertados > 0) {
                const [nuevos, registrados] = await Promise.all([
                    productosService.listarProductosAdmin({ resumenInventario: true }),
                    productosService.listarCodigosBarrasRegistrados(),
                ]);
                repartirSkus(nuevos);
                setCodigosRegistrados(registrados);
            }
            toast.dismiss(toastId);
            if (result.errores.length > 0) {
                toast.warning(`${result.insertados} de ${result.total} productos importados desde ${formatoLabel}. ${result.errores.length} fila(s) con errores.`);
            }
            else if (result.insertados > 0) {
                toast.success(`${result.insertados} producto(s) importados correctamente desde ${formatoLabel}.`);
            }
            else {
                toast.warning('Ningún producto fue importado. Revisa el archivo.');
            }
            if (result.secuencia && result.secuencia.incrementados > 0) {
                const { codigo, contadorAnterior, contadorNuevo } = result.secuencia;
                toast.info(`Contador ${codigo}: ${contadorAnterior} → ${contadorNuevo} productos.`);
            }
            return result;
        }
        catch (error: unknown) {
            toast.dismiss(toastId);
            const mensaje = (error as { message?: string } | null)?.message || 'No se pudo importar el archivo.';
            toast.error(mensaje);
            throw error instanceof Error ? error : new Error(mensaje);
        }
    };
    return { exportarCatalogoExcel, importarCatalogoExcel };
}
