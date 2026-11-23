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


export const getLogoId = (logo: any): string =>
  String(logo?.iud || logo?.id || logo?._id || '').trim();


export const notifyCorporateLogoUpdated = (): void => {
  window.dispatchEvent(new Event(CORPORATE_LOGO_UPDATED_EVENT));
};
