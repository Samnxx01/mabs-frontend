import { type CatalogoValor } from '@/app/services/catalogoValorService';

/** Tipos, constantes y utilidades de CatalogosParametrizacionModal, separados del componente y de su hook. */
export type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Grupo que se muestra al abrir; sin él, el primero de la lista. */
  grupoInicial?: string;
};


export type Draft = { codigo: string; nombre: string; descripcion: string; orden: string };


export const DRAFT_VACIO: Draft = { codigo: '', nombre: '', descripcion: '', orden: '0' };


export const ETIQUETA_GRUPO: Record<string, string> = {
  CARRITO_ESTADO: 'Estados del carrito',
  CARRITO_ESTADO_VENTA: 'Estados de la venta vinculada',
  CANAL_VENTA: 'Canales de venta',
  ORDEN_COMPRAS_CLIENTE: 'Orden del reporte de compras',
};


export const errMsg = (e: unknown, f: string): string =>
  (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);


export const idDe = (v: CatalogoValor): string => String(v.iud ?? v._id ?? '');

/** Administración de catálogos dinámicos (reemplazan los enum fijos de los modelos). */
