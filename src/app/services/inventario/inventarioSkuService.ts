/** Validaciones y payloads de SKU; bloquea escrituras invalidas antes de llegar al adaptador HTTP. */
import type { SkuForm } from '@/app/types/inventarioProductosPresentacion';
import type { BackendProducto } from '../productosService';
import { getProductoId, normalizarCodigoBarrasAlfanumerico } from './inventarioBarcodeService';
/** Normaliza SKU/codigo, evita duplicados y valida stock minimo al editar. No muta el formulario. */
export function prepararSkuInventario(skuForm: SkuForm, skuEditandoId: string | null, productosSku: BackendProducto[], codigosBarrasExistentes: string[]) {
    const sku = skuForm.sku.trim().toUpperCase();
    const nombre = skuForm.nombre.trim();
    const precio = Number(skuForm.precio);
    const stockMinimo = Number(skuForm.stockMinimo || 0);
    const codigoManual = skuForm.codigoBarras.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!sku || !nombre) {
        throw new Error('SKU y nombre son obligatorios.');
        ;
    }
    if (!precio || precio < 1) {
        throw new Error('El precio debe ser mayor a 0.');
        ;
    }
    if (codigoManual && (codigoManual.length < 8 || codigoManual.length > 14)) {
        throw new Error('Codigo de barras manual: entre 8 y 14 caracteres alfanumericos.');
        ;
    }
    const productoEditando = skuEditandoId
        ? productosSku.find((item) => getProductoId(item) === skuEditandoId)
        : null;
    const codigoOriginal = normalizarCodigoBarrasAlfanumerico(String(productoEditando?.codigoBarras || ''));
    const codigosDuplicados = codigosBarrasExistentes.filter((codigo) => codigo !== codigoOriginal);
    if (codigoManual && codigosDuplicados.includes(codigoManual)) {
        throw new Error('El codigo debe ser unico.');
        ;
    }
    const stockKardex = Number(skuForm.stockKardex || 0);
    if (skuEditandoId && stockMinimo > stockKardex) {
        throw new Error(`El stock minimo (${stockMinimo}) no puede superar el stock kardex (${stockKardex}).`);
        ;
    }
    const payloadBase = {
        nombre,
        precio,
        moneda: 'COP' as const,
        tipo: skuForm.tipo || 'FISICO',
        unidadMedida: skuForm.unidadMedida,
        stockMinimo: Number.isNaN(stockMinimo) ? 0 : stockMinimo,
        descripcion: skuForm.descripcion.trim(),
        descripcionCorta: nombre,
        estadoCatalogo: 'ACTIVO',
        ...(codigoManual ? { codigoBarras: codigoManual } : {}),
    };
    return { sku, payloadBase };
}
