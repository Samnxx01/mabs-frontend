/**
 * Activa una vez, en toda la aplicación, la conservación de lo escrito ante una recarga (ver
 * services/comun/conservarCampos.ts). No pide nada a la red ni guarda contraseñas.
 */
import { useEffect } from 'react';
import { iniciarConservacionCampos } from '@/app/services/comun/conservarCampos';

export function useConservarCampos(): void {
  useEffect(() => iniciarConservacionCampos(), []);
}
