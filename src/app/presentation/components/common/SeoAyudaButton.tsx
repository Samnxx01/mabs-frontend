import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const VARIABLES_BACKEND: Array<[string, string]> = [
  ['SEO_SITE_URL', 'Dominio público del sitio, ej. https://su-dominio.com (si falta, usa PUBLIC_BASE_URL_MABS_FRONTEND).'],
  ['SEO_GOOGLE_VERIFICATION', 'Código de verificación de Google Search Console.'],
  ['SEO_BING_VERIFICATION', 'Código de verificación de Bing Webmaster Tools.'],
  ['SEO_PUBLIC_PATHS', 'Rutas que van al sitemap, separadas por coma. Ej: /public/render/home,/sobre-nosotros'],
  ['SEO_DISALLOW_PATHS', 'Rutas que los buscadores no deben indexar (robots.txt y etiqueta noindex).'],
  ['SEO_INDEXABLE', 'true / false. Con false se bloquea todo el sitio (útil en pruebas).'],
];

const ENLACES_AYUDA: Array<{ grupo: string; enlaces: Array<{ titulo: string; url: string }> }> = [
  {
    grupo: 'Google',
    enlaces: [
      { titulo: 'Guía de inicio de SEO de Google', url: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=es' },
      { titulo: 'Google Search Console (agregar y verificar el sitio)', url: 'https://search.google.com/search-console' },
      { titulo: 'Cómo verificar la propiedad del sitio', url: 'https://support.google.com/webmasters/answer/9008080?hl=es' },
      { titulo: 'Qué es un sitemap y cómo enviarlo', url: 'https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=es' },
      { titulo: 'Introducción a robots.txt', url: 'https://developers.google.com/search/docs/crawling-indexing/robots/intro?hl=es' },
      { titulo: 'URL canónicas', url: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls?hl=es' },
      { titulo: 'Datos estructurados de organización', url: 'https://developers.google.com/search/docs/appearance/structured-data/organization?hl=es' },
      { titulo: 'SEO para sitios hechos con JavaScript', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics?hl=es' },
      { titulo: 'Probar resultados enriquecidos', url: 'https://search.google.com/test/rich-results' },
    ],
  },
  {
    grupo: 'Bing y redes sociales',
    enlaces: [
      { titulo: 'Bing Webmaster Tools', url: 'https://www.bing.com/webmasters' },
      { titulo: 'Open Graph (cómo se ve al compartir el enlace)', url: 'https://ogp.me' },
    ],
  },
];

/** Botón de ayuda: explica cómo parametrizar el SEO y reúne las páginas oficiales de ayuda. */
export default function SeoAyudaButton({ etiqueta = 'Guía de SEO' }: { etiqueta?: string }): React.ReactElement {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" variant="secondary" size="sm" className="border border-primary/20" onClick={() => setOpen(true)} title="Ayuda: cómo parametrizar el SEO" aria-label="Ayuda: cómo parametrizar el SEO">
        <HelpCircle className="h-4 w-4 mr-1.5" />
        {etiqueta}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>¿Cómo aparece mi empresa en Google?</DialogTitle>
            <DialogDescription>
              Lo que ven los buscadores sale de este perfil y de la configuración del servidor.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-sm">
            <section>
              <h3 className="font-semibold">1. Desde esta pantalla</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li><b>Razón social</b>: título de la pestaña y nombre que muestra Google.</li>
                <li><b>Descripción</b>: texto debajo del nombre en los resultados. Escríbala clara, de 120 a 160 caracteres.</li>
                <li><b>Móvil corporativo</b>: teléfono de contacto de la empresa.</li>
                <li><b>Logo corporativo</b>: ícono de la pestaña e imagen al compartir el enlace.</li>
                <li>El perfil debe estar <b>publicado</b>; si no, los buscadores no lo ven.</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold">2. Botón "Configurar SEO" de esta tarjeta</h3>
              <p className="mb-2 text-muted-foreground">
                Allí se guardan el dominio, los códigos de Google y Bing, las páginas del sitemap y las rutas bloqueadas; se aplican sin reiniciar.
                Lo que deje vacío usa, como respaldo, estas variables del .env del backend (requieren reinicio):
              </p>
              <div className="space-y-2">
                {VARIABLES_BACKEND.map(([nombre, detalle]) => (
                  <div key={nombre} className="rounded-md border p-2">
                    <code className="font-mono text-xs font-semibold">{nombre}</code>
                    <p className="text-muted-foreground">{detalle}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="font-semibold">3. Pasos para aparecer en Google</h3>
              <ol className="list-decimal space-y-1 pl-5">
                <li>Complete el formulario "Configurar SEO" y guarde.</li>
                <li>Verifique que <code>/robots.txt</code> y <code>/sitemap.xml</code> abren en su dominio.</li>
                <li>En Google Search Console agregue su dominio y verifíquelo (etiqueta, archivo HTML o DNS).</li>
                <li>Envíe el sitemap <code>/sitemap.xml</code> y pida indexar la página principal.</li>
                <li>Repita en Bing Webmaster Tools. La aparición puede tardar de días a semanas.</li>
              </ol>
            </section>

            <section>
              <h3 className="font-semibold">4. Páginas de ayuda sobre SEO</h3>
              {ENLACES_AYUDA.map(({ grupo, enlaces }) => (
                <div key={grupo} className="mt-2">
                  <p className="text-xs font-medium uppercase text-muted-foreground">{grupo}</p>
                  <ul className="list-disc space-y-1 pl-5">
                    {enlaces.map(({ titulo, url }) => (
                      <li key={url}>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:opacity-80">
                          {titulo}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
