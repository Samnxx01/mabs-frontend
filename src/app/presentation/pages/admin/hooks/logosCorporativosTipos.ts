import { CORPORATE_LOGO_UPDATED_EVENT } from '@/app/presentation/components/common/CorporateFavicon';
import { type LogoBreakpointDims, type LogoNavbarTipo } from '@/app/utils/logoDimensiones';

/** Tipos, constantes y utilidades de LogosCorporativos, separados del componente y de su hook. */
export const DIMENSION_FIELDS: { tipo: LogoNavbarTipo; label: string }[] = [
  { tipo: 'publico', label: 'Navbar público' },
  { tipo: 'privado', label: 'Navbar privado' },
];

export const BREAKPOINT_FIELDS: { bp: keyof LogoBreakpointDims; label: string }[] = [
  { bp: 'movil', label: 'Móvil (< 768px)' },
  { bp: 'escritorio', label: 'Escritorio (≥ 768px)' },
];


export const ITEMS_PER_PAGE = 10;


export type TenantOption = {
  id: string;
  label: string;
  razonSocial?: string;
  estadoPerfilCorporativo?: string;
};


export const getReadableErrorMessage = (error: unknown, fallback: string) => {
  const rawMessage =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message?: unknown }).message || '')
        : '';

  const cleaned = rawMessage.replace(/^\[\d+\]\s*/, '').trim();
  return cleaned || fallback;
};


/** Logo de la lista tal como lo devuelve el backend (campos opcionales: la API es laxa). */
export interface LogoRegistro extends Record<string, unknown> {
  iud?: string;
  id?: string;
  _id?: string;
  nombre?: string;
  nombre_documento?: string;
  mimetype?: string;
  usuCreacion?: string;
  createdAt?: string;
  perfilCorporativoLabel?: string;
  estadoActivo?: boolean;
  estadoPublico?: boolean;
  dimensiones?: Partial<Record<LogoNavbarTipo, Partial<LogoBreakpointDims>>> | null;
}

/** Respuesta del listado de logos. */
export interface LogosRespuesta extends Record<string, unknown> {
  logos?: LogoRegistro[];
}

/** Logo abierto en el visor (imagen ya convertida en data URI). */
export interface LogoSeleccionado {
  id: string;
  url: string;
  nombre?: string;
  mimetype?: string;
  estadoActivo: boolean;
  estadoPublico: boolean;
}

export const getLogoId = (logo: LogoRegistro | null | undefined): string =>
  String(logo?.iud || logo?.id || logo?._id || '').trim();


export const notifyCorporateLogoUpdated = (): void => {
  window.dispatchEvent(new Event(CORPORATE_LOGO_UPDATED_EVENT));
};
