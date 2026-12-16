import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import AboutUsWidget from '@/app/presentation/components/about/AboutUsWidget';
import { useBannerLivePreview } from './hooks/useBannerLivePreview';
import { Props } from './hooks/bannerLivePreviewTipos';
export type { BannerPreviewForm } from './hooks/bannerLivePreviewTipos';

const documento = '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><div id="banner-preview-root"></div></body></html>';

/** El iframe ofrece un viewport real: las media queries responden al dispositivo elegido. */


export default function BannerLivePreview(props: Props) {
  const { form } = props;
  const {
    contenedor,
    frame,
    ancho,
    escala,
    imagen,
    dispositivo,
    setDispositivo,
    destino,
    setDestino,
    alto,
  } = useBannerLivePreview(props);

  return <section className="min-w-0 space-y-3 rounded-lg border bg-muted/20 p-3" aria-label="Vista previa del banner">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm font-medium">Vista previa en vivo</p>
      <div className="flex gap-2" role="group" aria-label="Dispositivo de previsualización">
        <Button type="button" size="sm" variant={dispositivo === 'movil' ? 'default' : 'outline'} aria-pressed={dispositivo === 'movil'} onClick={() => setDispositivo('movil')}>Móvil</Button>
        <Button type="button" size="sm" variant={dispositivo === 'pc' ? 'default' : 'outline'} aria-pressed={dispositivo === 'pc'} onClick={() => setDispositivo('pc')}>PC</Button>
      </div>
    </div>
    <p className="text-xs text-muted-foreground">{ancho} px de ancho · Se actualiza con tus cambios sin guardar. El botón de esta vista previa no navega.</p>
    {!imagen && form.imagenModo !== 'TEXTO' ? <p className="text-xs text-muted-foreground">La imagen es opcional. Puedes agregar una para verla en el banner.</p> : null}
    <div ref={contenedor} className="min-w-0 overflow-hidden rounded-md border bg-background">
      <div style={{ width: ancho * escala, height: alto * escala, margin: '0 auto', position: 'relative' }}>
        <iframe ref={frame} title={`Vista previa del banner en ${dispositivo === 'movil' ? 'móvil' : 'PC'}`}
          srcDoc={documento} sandbox="allow-same-origin" scrolling="no"
          onLoad={() => setDestino(frame.current?.contentDocument?.getElementById('banner-preview-root') || null)}
          style={{ display: 'block', border: 0, width: ancho, height: alto, transform: `scale(${escala})`, transformOrigin: 'top left' }} />
      </div>
    </div>
    {destino ? createPortal(<AboutUsWidget contenido={{
      imagen, tituloHtml: form.tittle, descripcionHtml: form.body, badge: form.subtittle, puntosClave: [],
      botonTexto: form.buttonText, botonLink: form.buttonLink, imagenModo: form.imagenModo,
      ajusteImagen: form.ajusteImagen, bannerResponsive: form.bannerResponsive,
    }} visual={{ render: 'TARJETA', flotante: false, cerrable: false, ancho: '100%' }} onBotonClick={() => {}} />, destino) : null}
  </section>;

}
