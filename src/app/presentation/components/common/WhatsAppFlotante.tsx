import React, { useCallback, useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { obtenerRedesSocialesPublico } from '@/app/services/redesSocialesService';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

/** Solo enlaces http(s): el valor lo escribe un admin y se usa como href. */
const esEnlaceSeguro = (valor: string): boolean => /^https?:\/\//i.test(valor);

/**
 * Botón flotante de WhatsApp para las vistas públicas. Usa la misma parametrización de redes
 * sociales del footer (Parametrización → Redes sociales): si el enlace de WhatsApp está vacío el
 * botón no se muestra, y se actualiza en vivo cuando el admin lo cambia.
 */
export default function WhatsAppFlotante(): React.ReactElement | null {
  const [enlace, setEnlace] = useState('');

  const cargar = useCallback(() => {
    obtenerRedesSocialesPublico()
      .then((res) => setEnlace(String(res?.redes?.whatsapp ?? '').trim()))
      .catch(() => { /* se conserva el estado actual */ });
  }, []);

  useEffect(() => { cargar(); }, [cargar]);
  useContenidoPublicoEnVivo('redes-sociales', cargar);

  if (!enlace || !esEnlaceSeguro(enlace)) return null;

  return (
    <a
      href={enlace}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      title="Escríbenos por WhatsApp"
      // Colores parametrizados en la paleta (COLOR_WHATSAPP / COLOR_WHATSAPP_ICONO). No hay color por defecto: sin
      // valor definido se usan los colores del tema (--button / --button-foreground).
      style={{
        backgroundColor: 'hsl(var(--whatsapp, var(--button)))',
        color: 'hsl(var(--whatsapp-icono, var(--whatsapp-foreground, var(--button-foreground))))',
      }}
      className="
        fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6
        flex h-12 w-12 items-center justify-center rounded-full sm:h-14 sm:w-14
        border border-border shadow-lg
        transition-transform duration-200 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
      "
    >
      <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7" />
    </a>
  );
}
