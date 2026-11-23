import { type ActionId } from '@/app/presentation/actions';
import { type InventarioProveedor, type InventarioTipoProveedor } from '@/app/services/inventarioService';
import { type InventarioProveedorDraft } from '@/app/types/inventarioProductosPresentacion';

/** Tipos, constantes y utilidades de InventarioProveedorModal, separados del componente y de su hook. */
export type GeoCiudad = { ciudadId: string; nombre_ciudad: string };

export type GeoDepartamento = {
  departamentoId: string;
  nombre_departamento?: string;
  nombre_Departamento?: string;
  nombre_Dapartamento?: string;
  ciudades?: GeoCiudad[];
};

export type GeoPais = { Id: string; nombre_pais: string };




export const draftInicial: InventarioProveedorDraft = {
  nombre: '',
  nit: '',
  correo: '',
  telefono: '',
  direccion: '',
  tipoProveedorId: '',
  paisId: '1',
  departamentoId: '',
  ciudadId: '',
  aplicaIva: false,
  responsabilidadesFiscales: [],
};


export const RESPONSABILIDADES_OFICIALES = ['O-13', 'O-15', 'O-23', 'O-47', 'R-99-PN'] as const;

export const RESPONSABILIDAD_COMODIN = 'R-99-PN';


export type TipoProveedorDraft = {
  codigo: string;
  nombre: string;
  descripcion: string;
};


export const tipoProveedorInicial: TipoProveedorDraft = {
  codigo: '',
  nombre: '',
  descripcion: '',
};


export type InventarioProveedorModalProps = {
  open: boolean;
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (draft: InventarioProveedorDraft) => Promise<void>;
  showTrigger?: boolean;
  triggerClassName?: string;
  triggerActionId?: ActionId;
  proveedor?: InventarioProveedor | null;
};


export const getTipoProveedorId = (tipo: InventarioTipoProveedor): string =>
  String(tipo._id || tipo.iud || '');

/** Id del tipo guardado en el proveedor: puede venir populado o como id crudo. */

export const getTipoIdDeProveedor = (proveedor: InventarioProveedor | null): string => {
  const ref = proveedor?.tipoProveedorId;
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  return String(ref._id || ref.iud || '');
};


export const DEPARTAMENTO_NOMBRES: Record<string, string> = {
  '1': 'Amazonas',
  '2': 'Antioquia',
  '3': 'Arauca',
  '4': 'Atlantico',
  '5': 'Bogota D.C.',
  '6': 'Bolivar',
  '7': 'Boyaca',
  '8': 'Caldas',
  '9': 'Caqueta',
  '10': 'Casanare',
  '11': 'Cauca',
  '12': 'Cesar',
  '13': 'Choco',
  '14': 'Cordoba',
  '15': 'Cundinamarca',
  '16': 'Guainia',
  '17': 'Guaviare',
  '18': 'Huila',
  '19': 'La Guajira',
  '20': 'Magdalena',
  '21': 'Meta',
  '22': 'Narino',
  '23': 'Norte de Santander',
  '24': 'Putumayo',
  '25': 'Quindio',
  '26': 'Risaralda',
  '27': 'San Andres y Providencia',
  '28': 'Santander',
  '29': 'Sucre',
  '30': 'Tolima',
  '31': 'Valle del Cauca',
  '32': 'Vaupes',
  '33': 'Vichada',
};


export const getDepartamentoNombre = (dep: GeoDepartamento): string =>
  dep.nombre_departamento ||
  dep.nombre_Dapartamento ||
  dep.nombre_Departamento ||
  DEPARTAMENTO_NOMBRES[String(dep.departamentoId)] ||
  `Departamento ${dep.departamentoId}`;
