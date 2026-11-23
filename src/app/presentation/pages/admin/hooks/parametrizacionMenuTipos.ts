import { Crown, Home, Landmark, LayoutDashboard, Settings, ShieldCheck, User } from 'lucide-react';
import { RouteCatalogItem } from '@/app/services/routeService';

/** Tipos, constantes y utilidades de ParametrizacionMenu, separados del componente y de su hook. */
export type MenuKey = 'PANEL_ADMIN' | 'MI_MEMBRESIA' | 'MI_PERFIL';


export interface SlotState {
  route: RouteCatalogItem | null;
  enabled: boolean;
  label: string;
  order: number;
  saving: boolean;
  saved: boolean;
}


export interface NavbarItemState {
  route: RouteCatalogItem;
  enabled: boolean;
  saving: boolean;
}


export interface SidebarItemState {
  route: RouteCatalogItem;
  enabled: boolean;
  saving: boolean;
}


export interface VisibilityModalState {
  open: boolean;
}


export interface FormularioRutaOption {
  iud: string;
  name: string;
  path: string;
}



export interface MenuTagFormState {
  id: string | null;
  nombreTag: string;
  codigo: string;
  descripcion: string;
  rutaId: string;
  label: string;
  iconKey: string;
  order: string;
  estado: boolean;
  tagTenantSuperAdminIds: string[];
  tagTenantGlobalIds: string[];
  tagTenantCorporativoId: string | null;
  permitirSinTenant: boolean;
}


export const USER_MENU_SLOTS: { key: MenuKey; title: string; description: string; Icon: React.ElementType }[] = [
  {
    key: 'PANEL_ADMIN',
    title: 'Panel Admin',
    description: 'Acceso legacy al panel de administracion.',
    Icon: ShieldCheck,
  },
  {
    key: 'MI_MEMBRESIA',
    title: 'Mi Membresia',
    description: 'Acceso legacy al dashboard de membresia.',
    Icon: Crown,
  },
  {
    key: 'MI_PERFIL',
    title: 'Mi Perfil',
    description: 'Acceso legacy al perfil del usuario.',
    Icon: User,
  },
];


export const ICON_OPTIONS = [
  { value: 'USER', label: 'Usuario', Icon: User },
  { value: 'HOME', label: 'Inicio', Icon: Home },
  { value: 'CROWN', label: 'Membresia', Icon: Crown },
  { value: 'LAYOUT_DASHBOARD', label: 'Dashboard', Icon: LayoutDashboard },
  { value: 'SETTINGS', label: 'Configuracion', Icon: Settings },
  { value: 'LANDMARK', label: 'Banco', Icon: Landmark },
];


export const EMPTY_TAG_FORM: MenuTagFormState = {
  id: null,
  nombreTag: '',
  codigo: '',
  descripcion: '',
  rutaId: '',
  label: '',
  iconKey: 'USER',
  order: '0',
  estado: true,
  tagTenantSuperAdminIds: [],
  tagTenantGlobalIds: [],
  tagTenantCorporativoId: null,
  permitirSinTenant: false,
};


export const normalizeCode = (value: string): string =>
  value
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
