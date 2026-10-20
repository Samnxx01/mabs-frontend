import React, { useCallback, useEffect, useState } from 'react';
import { obtenerRedesSocialesPublico } from '@/app/services/redesSocialesService';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

/** Solo enlaces http(s): el valor lo escribe un admin y se usa como href. */
const esEnlaceSeguro = (valor: string): boolean => /^https?:\/\//i.test(valor);

/** Logo de WhatsApp (burbuja con teléfono). Lucide no trae íconos de marca; hereda el color con currentColor. */
function WhatsAppLogo({ className }: { className?: string }): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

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
        group flex h-14 w-14 items-center justify-center rounded-full sm:h-16 sm:w-16
        border border-border shadow-xl
        transition-transform duration-200 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
      "
    >
      {/* Halo que pulsa para llamar la atención; se apaga si el usuario pidió menos movimiento. */}
      <span
        aria-hidden="true"
        style={{ backgroundColor: 'hsl(var(--whatsapp, var(--button)))' }}
        className="absolute inset-0 -z-10 rounded-full opacity-40 motion-safe:animate-ping"
      />
      <WhatsAppLogo className="h-8 w-8 sm:h-9 sm:w-9" />
    </a>
  );
}
