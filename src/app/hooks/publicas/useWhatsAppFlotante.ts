import { useCallback, useEffect, useState } from "react";
import { obtenerRedesSocialesPublico } from "@/app/services/redesSocialesService";
import { useContenidoPublicoEnVivo } from "@/app/realtime/contenidoPublicoRealtime";

/** Estado y efectos de WhatsAppFlotante; conserva orden, consultas y mensajes de la vista original. */
const esEnlaceSeguro = (valor: string): boolean => /^https?:\/\//i.test(valor);

/** Modelo consumido por la vista; no renderiza JSX ni cambia reglas del dominio. */
export function useWhatsAppFlotante() {
  const [enlace, setEnlace] = useState('');

  const cargar = useCallback(() => {
    obtenerRedesSocialesPublico()
      .then((res) => setEnlace(String(res?.redes?.whatsapp ?? '').trim()))
      .catch(() => { /* se conserva el estado actual */ });
  }, []);

  useEffect(() => { cargar(); }, [cargar]);
  useContenidoPublicoEnVivo('redes-sociales', cargar);


  return { enlace };
}

export { esEnlaceSeguro };
