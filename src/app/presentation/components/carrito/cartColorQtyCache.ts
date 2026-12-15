// Compatibilidad: cantidades y agrupación pertenecen al servicio de carrito.
export { pruneColorQtyCache, saveColorQty, clearColorQty, resolveLegacyColorQtyMap, isLegacyMultiColorLine, groupCartItemsByProduct } from '@/app/services/carrito/cantidadesColor';
export type { CartProductGroup } from '@/app/services/carrito/cantidadesColor';
