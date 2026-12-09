import { Link } from 'react-router-dom';
import { Mail, Phone, Clock, Loader2 } from 'lucide-react';
import { colorIconoFooter } from '@/app/utils/coloresOpcionales';
import { appendPublicAttributionToInternalPath } from '@/app/services/publicAttributionParams';
import { type FooterProps } from '@/types/components';
import { useFooter } from './hooks/useFooter';
import { ICONOS_REDES } from './hooks/footerTipos';

export default function Footer(props: FooterProps = {}): React.ReactElement {
  const {
    isMinimal,
    suscribirNewsletter,
    redesVisibles,
    linksToRender,
    razonSocial,
    textoDerechosAutor,
    correo,
    telefono,
    prefijo,
    horario,
    newsletterEmail,
    setNewsletterEmail,
    newsletterBusy,
    newsletterMessage,
    loading,
    redes,
  } = useFooter(props);

  if (isMinimal) {
    return (
      <footer className="bg-muted py-4 mt-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-xs md:text-sm text-muted-foreground">
            © {new Date().getFullYear()} {textoDerechosAutor}. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    );
  }

  if (loading) {
    return (
      <footer className="bg-muted/50 py-8 md:py-12">
        <div className="container mx-auto px-4 flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-muted/50 py-8 md:py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          <div className="col-span-1 sm:col-span-2 lg:col-span-1">
            <h6 className="text-lg md:text-xl font-bold mb-3 md:mb-4 text-foreground">{razonSocial}</h6>
  
            {redesVisibles.length > 0 && (
              <div className="flex gap-3 mt-4">
                {redesVisibles.map((red) => {
                  const { icono: Icono, etiqueta } = ICONOS_REDES[red];
                  return (
                    <a
                      key={red}
                      href={redes[red]}
                      target="_blank"
                      rel="noopener noreferrer"
                      // Color del ícono parametrizado en la paleta (propio → general del footer → texto del tema).
                      style={{ color: colorIconoFooter(ICONOS_REDES[red].cssVar, '--foreground') }}
                      className="transition-colors p-2 hover:bg-primary/10 rounded-full"
                      aria-label={etiqueta}
                    >
                      <Icono className="h-5 w-5" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <div className="col-span-1">
            <h6 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-foreground">Enlaces Rapidos</h6>
            <nav className="flex flex-col gap-2 md:gap-2.5">
              {linksToRender.map((link) => (
                <Link key={`${link.path}-${link.label}`} to={appendPublicAttributionToInternalPath(link.path)} className="text-sm md:text-base text-muted-foreground hover:text-primary hover:underline transition-colors">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="col-span-1">
            <h6 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-foreground">Contacto</h6>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2">
                <Mail
                  className="h-4 w-4 md:h-5 md:w-5 mt-0.5 flex-shrink-0"
                  style={{ color: colorIconoFooter('--icono-correo', '--muted-foreground') }}
                />
                <a
                  href={`mailto:${correo}`}
                  className="text-sm md:text-base text-muted-foreground hover:text-primary transition-colors break-all"
                >
                  {correo}
                </a>
              </div>
              {telefono && (
                <div className="flex items-start gap-2">
                  <Phone
                    className="h-4 w-4 md:h-5 md:w-5 mt-0.5 flex-shrink-0"
                    style={{ color: colorIconoFooter('--icono-telefono', '--muted-foreground') }}
                  />
                  <a
                    href={`tel:${prefijo ?? ''}${telefono}`}
                    className="text-sm md:text-base text-muted-foreground hover:text-primary transition-colors"
                  >
                    {prefijo} {telefono}
                  </a>
                </div>
              )}
              <div className="flex items-start gap-2">
                <Clock
                  className="h-4 w-4 md:h-5 md:w-5 mt-0.5 flex-shrink-0"
                  style={{ color: colorIconoFooter('--icono-horario', '--muted-foreground') }}
                />
                <p className="text-sm md:text-base text-muted-foreground">{horario}</p>
              </div>
            </div>
          </div>

          <div className="col-span-1 sm:col-span-2 lg:col-span-1">
            <h6 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-foreground">Newsletter</h6>
            <p className="text-sm md:text-base text-muted-foreground mb-3">Suscribete para recibir ofertas exclusivas</p>
            <form onSubmit={suscribirNewsletter} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email" required maxLength={254} aria-label="Correo para Newsletter" value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)} disabled={newsletterBusy}
                placeholder="Tu email"
                className="flex-1 px-3 py-2 text-sm md:text-base border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button type="submit" disabled={newsletterBusy} className="px-4 py-2 text-sm md:text-base bg-button text-button-foreground rounded-md hover:bg-button/90 transition-colors whitespace-nowrap">
                {newsletterBusy ? 'Guardando…' : 'Suscribirse'}
              </button>
            </form><p role="status" aria-live="polite" className="mt-2 text-sm">{newsletterMessage}</p>
          </div>
        </div>

        <div className="border-t border-border mt-8 md:mt-12 pt-6">
          <p className="text-xs md:text-sm text-muted-foreground text-center">
            © {new Date().getFullYear()} {textoDerechosAutor}. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );

}

// PR hecho por Gustavo Pereira el 13-02-2026
