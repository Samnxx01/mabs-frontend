/**
 * Enlace público de WhatsApp parametrizado en redes sociales, actualizado en vivo.
 */
import { useCallback, useEffect, useState } from 'react';
import { obtenerRedesSocialesPublico } from '@/app/services/redesSocialesService';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

/** Solo enlaces http(s): el valor lo escribe un admin y se usa como href. */
const esEnlaceSeguro = (valor: string): boolean => /^https?:\/\//i.test(valor);

/** @returns El enlace listo para usarse como href, o una cadena vacía si no hay uno válido. */
export function useEnlaceWhatsApp(): string {
  const [enlace, setEnlace] = useState('');

  const cargar = useCallback(() => {
    obtenerRedesSocialesPublico()
      .then((res) => setEnlace(String(res?.redes?.whatsapp ?? '').trim()))
      .catch(() => { /* se conserva el estado actual */ });
  }, []);

  useEffect(() => { cargar(); }, [cargar]);
  useContenidoPublicoEnVivo('redes-sociales', cargar);

  return esEnlaceSeguro(enlace) ? enlace : '';
}
