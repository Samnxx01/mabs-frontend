import React from 'react';
import { Boxes } from 'lucide-react';
import { type InventarioComprasConfig, type InventarioConfig, type MetodoValuacion } from '@/app/services/inventarioService';
import { type InventarioModuloCatalogo, type InventarioTabValue } from '../../inventario/inventarioModulosCatalog';

/** Tipos, constantes y utilidades de ConfigInventario, separados del componente y de su hook. */
export type ConfigInventarioProps = {
  config: InventarioConfig | null;
  periodo: string;
  saving: boolean;
  setPeriodo: React.Dispatch<React.SetStateAction<string>>;
  actualizarMetodo: (metodoValuacion: MetodoValuacion, anioFiscal?: number) => Promise<void>;
  actualizarConfigCompras?: (compras: InventarioComprasConfig) => Promise<void>;
  cerrarPeriodo: () => Promise<void>;
  /** Si no se pasa (p. ej. uso fuera de `Inventario.tsx`), las tarjetas no cambian de pestaña. */
  onNavigateTab?: (tab: InventarioTabValue) => void;
  /**
   * Opcional: limita qué tarjetas se muestran (p. ej. según permisos o tenant).
   * Por defecto se muestran todas las que tengan `cardDescription` en el catálogo.
   */
  filtroModulos?: (m: InventarioModuloCatalogo) => boolean;
};


export type ConfigInventarioGridItem = {
  tab: InventarioTabValue;
  title: string;
  description: string;
  path: string;
  pathSegment: string;
  icon: typeof Boxes;
  /** Path del catalogo para enfocar el modal de autorizacion. */
  catalogPath: string;
  /** Id en GET `/config/tarjetas` (solo tarjetas dinamicas). */
  tarjetaId?: string;
  rutaId?: string | null;
  tenantSuperAdminId?: string | null;
  orden?: number;
};


export type EditarTarjetaFormState = {
  tarjetaId: string;
  titulo: string;
  descripcion: string;
  path: string;
  tab: InventarioTabValue;
  moduloPath: string;
  orden: string;
};
