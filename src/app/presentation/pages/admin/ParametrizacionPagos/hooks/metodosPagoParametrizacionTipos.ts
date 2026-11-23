import { type MetodoPagoPadre, type UsoMetodoPago } from '@/app/services/metodoPagoService';

/** Tipos, constantes y utilidades de MetodosPagoParametrizacion, separados del componente y de su hook. */
export type MetodosPagoParametrizacionProps = {
  embedded?: boolean;
  saving?: boolean;
  onMetodosActualizados?: () => void;
};


export const USOS_METODO: { valor: UsoMetodoPago; etiqueta: string }[] = [
  { valor: 'MEMBRESIA', etiqueta: 'Membresía' },
  { valor: 'PRODUCTOS', etiqueta: 'Productos' },
];

export type PadreDraft = {
  codigo: string; nombreMetodoPago: string; descripcion: string;
  catalogoMetodoCodigo: string; pasarelaPago: string; aplicaA: UsoMetodoPago[];
};

export const PADRE_DRAFT_INICIAL: PadreDraft = {
  codigo: '', nombreMetodoPago: '', descripcion: '', catalogoMetodoCodigo: '', pasarelaPago: '',
  aplicaA: ['MEMBRESIA', 'PRODUCTOS'],
};
/** Datos anteriores sin `aplicaA` equivalen a ambos usos. */

export const usosDe = (metodo: MetodoPagoPadre): UsoMetodoPago[] =>
  metodo.aplicaA?.length ? metodo.aplicaA : ['MEMBRESIA', 'PRODUCTOS'];


export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
