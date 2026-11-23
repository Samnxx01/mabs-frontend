/** Normalizacion e identificadores de codigos de barras; sin React. */
import type { BackendProducto } from "@/app/services/productosService";
export const normalizarCodigoBarrasAlfanumerico = (codigo: string): string => String(codigo || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
export const getProductoId = (producto: BackendProducto): string => String(producto.iud || producto._id || producto.id || '').trim();
/** Genera un codigo unico desde SKU: conserva 8-14 caracteres libres o busca un sufijo disponible. */
export const generarCodigoBarrasDesdeSkú = (sku: string, existentes: Set<string>): string => {
    const base = normalizarCodigoBarrasAlfanumerico(sku);
    if (!base) {
        const fallback = `B${Date.now().toString(36).toUpperCase()}`.slice(0, 12);
        return fallback;
    }
    // SKU ya válido y libre
    if (base.length >= 8 && base.length <= 14 && !existentes.has(base))
        return base;
    // Prefijo: si es > 10 chars lo acortamos para dejar espacio al sufijo consecutivo
    const prefix = base.length >= 8 ? base.slice(0, 10) : base;
    const minLen = Math.max(8, prefix.length + 1);
    for (let i = 1; i <= 9999; i++) {
        const suffix = String(i).padStart(minLen - prefix.length, '0');
        const candidato = (prefix + suffix).slice(0, 14);
        if (!existentes.has(candidato))
            return candidato;
    }
    return (base + Date.now().toString(36).toUpperCase()).slice(0, 14);
};
