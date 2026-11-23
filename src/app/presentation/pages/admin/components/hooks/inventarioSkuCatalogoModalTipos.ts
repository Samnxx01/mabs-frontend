import { type BackendProducto } from '@/app/services/productosService';

/** Tipos, constantes y utilidades de InventarioSkuCatalogoModal, separados del componente y de su hook. */
export const TIPO_TODOS = 'TODOS';


export const MONEY = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});


export type InventarioSkuCatalogoModalProps = {
  open: boolean;
  saving?: boolean;
  productos: BackendProducto[];
  /** SKUs inactivos (catálogo inactivo o producto desactivado): solo se muestran con el filtro de estado. */
  productosInactivos?: BackendProducto[];
  codigosRegistrados?: Set<string>;
  puedeGestionarSku?: boolean;
  /** Código pre-cargado al abrir (ej: desde pistola láser global) */
  initialFiltro?: string;
  onOpenChange: (open: boolean) => void;
  onSelectSku: (producto: BackendProducto) => void;
  onEditSku?: (producto: BackendProducto) => void;
  onDesactivarSku: (producto: BackendProducto) => Promise<void>;
  onReactivarSku?: (producto: BackendProducto) => Promise<void>;
  onEliminarSku: (producto: BackendProducto) => Promise<void>;
  onEliminarSkusMasivo?: (productos: BackendProducto[]) => Promise<void>;
  onGenerarCodigoBarras: (producto: BackendProducto) => Promise<void>;
  onRefresh?: () => Promise<void>;
  onExportarExcel?: (opciones: { tipo?: string; productos: BackendProducto[] }) => Promise<void>;
  onImportarExcel?: (file: File) => Promise<{ total: number; insertados: number; errores: { fila: number; error: string }[] }>;
  onGenerarCodigosMasivo?: (asignaciones: Array<{ producto: BackendProducto; codigoBarras: string }>) => Promise<void>;
  onEliminarCodigoBarras?: (productos: BackendProducto[]) => Promise<void>;
};
