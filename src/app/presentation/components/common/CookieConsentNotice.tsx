import { Button } from '@/components/ui/button';
import { useAvisoCookies } from '@/app/hooks/sesion/useAvisoCookies';

export default function CookieConsentNotice(): React.ReactElement | null {
  const { consent, editing, setEditing, storageError, choose, textoBoton } = useAvisoCookies();

  if (consent && !editing && !textoBoton) return null;
  if (consent && !editing) return (
    <div className="fixed bottom-3 left-3 z-[10000] max-w-xs">
      <Button type="button" variant="outline" size="sm" className="bg-background shadow-md" onClick={() => setEditing(true)}>{textoBoton}</Button>
      {storageError && <p role="status" className="mt-1 rounded border bg-background p-2 text-xs">Tu confirmación se conservará mientras esta página esté abierta. El navegador bloquea su almacenamiento.</p>}
    </div>
  );

  return (
    <section aria-labelledby="cookie-consent-title" aria-describedby="cookie-consent-description" className="fixed inset-x-3 bottom-3 z-[10000] mx-auto max-h-[85dvh] max-w-3xl overflow-y-auto rounded-xl border bg-background p-5 text-foreground shadow-2xl sm:p-6" data-newrelic-block>
      <h2 id="cookie-consent-title" className="text-lg font-semibold">Tu privacidad y el uso de cookies</h2>
      <p id="cookie-consent-description" className="mt-2 text-sm">MABS utiliza cookies, almacenamiento del navegador y herramientas de monitoreo. Estas funciones permanecen activas según la configuración del sitio. Al pulsar «Entendido», confirmas que has leído este aviso informativo.</p>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        <li><strong>Necesarias, siempre activas:</strong> mantener tu sesión, proteger tus solicitudes, conservar el carrito y continuar compras y procesos de referidos. También guardamos preferencias de la interfaz en el navegador.</li>
        <li><strong>Monitoreo con New Relic:</strong> cuando está habilitado, enviamos información de navegación, tiempos de carga, solicitudes y errores técnicos para detectar fallos y mejorar el servicio. Según la configuración, puede incluir trazas y reproducción de la sesión con el texto enmascarado.</li>
        <li><strong>Confirmación de lectura:</strong> la recordamos en este navegador durante 180 días. {textoBoton && <>Puedes consultar este aviso desde «{textoBoton}». </>}La confirmación cierra el aviso y mantiene todas las funciones configuradas activas.</li>
      </ul>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
        {consent && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cerrar</Button>}
        <Button type="button" onClick={choose}>Entendido</Button>
      </div>
    </section>
  );
}
