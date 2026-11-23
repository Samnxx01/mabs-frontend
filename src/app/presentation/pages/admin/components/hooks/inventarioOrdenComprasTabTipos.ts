import { type BodegaInventario, type InventarioConfig, type InventarioProveedor } from '@/app/services/inventarioService';
import { type BackendProducto } from '@/app/services/productosService';
import { type InventarioOrdenCompra } from '@/app/services/inventarioService';
import { type InventarioProveedorDraft } from '../InventarioProveedorModal';
import { totalLineaOrdenCompra } from '@/app/presentation/pages/admin/utils/ordenCompraLineaCalculo';

/** Tipos, constantes y utilidades de InventarioOrdenComprasTab, separados del componente y de su hook. */
export const DEFAULT_MONEY = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});


export const sumSubtotalOrdenCompraDefault = (oc: InventarioOrdenCompra): number =>
  (oc.items || []).reduce((acc, it) => acc + totalLineaOrdenCompra(it), 0);


export type InventarioOrdenComprasTabProps = {
  proveedorModalOpen: boolean;
  ordenCompraModalOpen: boolean;
  saving: boolean;
  proveedoresCompra: InventarioProveedor[];
  ordenesCompra: InventarioOrdenCompra[];
  bodegas: BodegaInventario[];
  productosSku: BackendProducto[];
  /** Si falta (panel sin padre), se usa formato COP por defecto. */
  money?: Intl.NumberFormat;
  ordenEdicion: InventarioOrdenCompra | null;
  setProveedorModalOpen: (open: boolean) => void;
  onOrdenCompraModalChange: (open: boolean) => void;
  abrirNuevaOrdenCompra: () => void;
  abrirEditarOrdenCompra: (oc: InventarioOrdenCompra) => void;
  guardarProveedorCompra: (draft: InventarioProveedorDraft) => Promise<void>;
  onProveedorActualizado?: (proveedor: InventarioProveedor) => void;
  onProveedorEliminado?: (id: string) => void;
  /** Opcional si el panel se monta sin `Inventario` (ruta mal resuelta); el listado se refresca con GET local. */
  refreshOrdenesCompra?: () => Promise<void>;
  /** Callbacks optimistas: actualizan el estado del padre sin hacer refetch. */
  onOrdenCreada?: (orden: InventarioOrdenCompra) => void;
  onOrdenEliminada?: (id: string) => void;
  onOrdenActualizadaEnPadre?: (orden: InventarioOrdenCompra) => void;
  /** Refresca solo stock y kardex (sin ordenes) después de un comprobante entrada. */
  refreshStockYKardex?: () => Promise<void>;
  /** Si falta, se calcula con `totalLineaOrdenCompra` (misma regla que `Inventario.tsx`). */
  sumSubtotalOrdenCompra?: (oc: InventarioOrdenCompra) => number;
  /** SuperAdmin de rama: habilita editar/eliminar OC fuera de VERIFICACION. */
  esTenantSuperAdmin?: boolean;
  /** Config inventario (recepcion automatica al guardar OC). */
  config?: InventarioConfig | null;
  nombreCorporativo?: string;
  /** Cambia a la pestaña "Configuracion TRM" (donde vive la parametrización completa de reglas contables). */
  onIrAParametrizacionReglas?: () => void;
};
