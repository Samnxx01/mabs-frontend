import { useCorporateFavicon } from '@/app/hooks/useCorporateFavicon';

export { CORPORATE_LOGO_UPDATED_EVENT } from '@/app/hooks/useCorporateFavicon';

export default function CorporateFavicon(): null {
  useCorporateFavicon();
  return null;
}
