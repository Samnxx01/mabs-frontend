import { type AplicaEnRegla, type BaseCalculoRegla, type ReglaContable, type TipoReglaContable } from '@/app/services/reglasContablesService';
import { type BackendCategoria } from '@/app/services/productosService';

/** Tipos, constantes y utilidades de ReglaContableFormSubmodal, separados del componente y de su hook. */
export type TenantOption = { value: string; label: string };


export type ReglaContableFormSubmodalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  registro?: ReglaContable | null;
  onGuardada?: () => void;
  tiposRefreshKey?: number;
  ambitosRefreshKey?: number;
  tarifasRefreshKey?: number;
  onAbrirParametrizacionTipos?: () => void;
  onAbrirParametrizacionAmbitos?: () => void;
  onAbrirParametrizacionTarifas?: () => void;
};


export type DraftRegla = {
  codigo: string;
  nombre: string;
  descripcion: string;
  tipo: TipoReglaContable;
  tarifaCodigo: string;
  tarifa: string;
  montoFijo: string;
  baseCalculo: BaseCalculoRegla;
  aplicaEn: AplicaEnRegla;
  aplicaEnCarrito: boolean;
  categoriasAplicacion: string[];
  productosAplicacion: string[];
  orden: string;
  estado: boolean;
};


export const draftInicial: DraftRegla = {
  codigo: '',
  nombre: '',
  descripcion: '',
  tipo: 'IVA',
  tarifaCodigo: '',
  tarifa: '0',
  montoFijo: '0',
  baseCalculo: 'SUBTOTAL_COMERCIAL',
  aplicaEn: 'VENTA',
  aplicaEnCarrito: false,
  categoriasAplicacion: [],
  productosAplicacion: [],
  orden: '0',
  estado: true,
};


export const draftDesdeRegistro = (registro: ReglaContable): DraftRegla => ({
  codigo: registro.codigo,
  nombre: registro.nombre,
  descripcion: registro.descripcion ?? '',
  tipo: registro.tipo,
  tarifaCodigo: registro.tarifaCodigo ?? '',
  tarifa: String(registro.tarifa ?? 0),
  montoFijo: String(registro.montoFijo ?? 0),
  baseCalculo: registro.baseCalculo,
  aplicaEn: registro.aplicaEn,
  aplicaEnCarrito: registro.aplicaEnCarrito === true,
  // Se completan aparte desde `listarAplicacionesRegla` (colección ReglaContableAplicacion) en el
  // useEffect de abajo; ya no vienen embebidos en el registro de ReglaContable.
  categoriasAplicacion: [],
  productosAplicacion: [],
  orden: String(registro.orden ?? 0),
  estado: registro.estado !== false,
});


export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;


export const backendId = (row: { _id?: string; iud?: string; id?: string } | null | undefined): string =>
  String(row?.iud || row?._id || row?.id || '');


export const categoriaLabel = (categoria: BackendCategoria): string => {
  const padre = typeof categoria.padre === 'object' && categoria.padre !== null ? categoria.padre.nombre : '';
  return padre ? `${padre} / ${categoria.nombre}` : categoria.nombre;
};
