import { useSincronizacionEndpointsVista } from '@/app/hooks/useSincronizacionEndpointsVista';

/** Montado una sola vez dentro del router: sincroniza los endpoints de cada vista que abre el rol DIOS. */
export default function SincronizadorEndpointsVista(): null {
  useSincronizacionEndpointsVista();
  return null;
}
