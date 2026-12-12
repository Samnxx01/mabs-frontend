import { useEffect, useRef, useState } from 'react';

import { Props } from './bannerLivePreviewTipos';

/**
 * Copia al documento del iframe de vista previa los estilos de la página (hojas, clases y variables CSS),
 * para que el banner se vea igual que en producción. Escribe solo en el DOM del iframe, no en el estado de React.
 * @param doc Documento del iframe.
 * @param origenEstilos Elemento desde el que se leen las variables CSS y la tipografía.
 */
function sincronizarEstilosEnDocumento(doc: Document, origenEstilos: HTMLElement): void {
  doc.head.querySelectorAll('[data-banner-style]').forEach(nodo => nodo.remove());
  document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach(nodo => {
    const copia = nodo.cloneNode(true) as HTMLElement;
    copia.setAttribute('data-banner-style', '');
    if (nodo instanceof HTMLLinkElement) (copia as HTMLLinkElement).href = nodo.href;
    doc.head.appendChild(copia);
  });
  doc.documentElement.className = document.documentElement.className;
  const estilos = getComputedStyle(origenEstilos);
  for (const propiedad of estilos) {
    if (propiedad.startsWith('--')) doc.documentElement.style.setProperty(propiedad, estilos.getPropertyValue(propiedad));
  }
  doc.body.style.fontFamily = estilos.fontFamily;
}

/**
 * Estado, efectos y acciones de BannerLivePreview. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useBannerLivePreview(props: Props) {
  const { archivo, imagenActual = '' } = props;

  const [dispositivo, setDispositivo] = useState<'movil' | 'pc'>('pc');

  const [local, setLocal] = useState<{ archivo: File; url: string } | null>(null);

  const [destino, setDestino] = useState<HTMLElement | null>(null);

  const [alto, setAlto] = useState(320);

  const [disponible, setDisponible] = useState(0);

  const contenedor = useRef<HTMLDivElement>(null);

  const frame = useRef<HTMLIFrameElement>(null);

  const ancho = dispositivo === 'movil' ? 390 : 1216;

  const escala = disponible ? Math.min(1, disponible / ancho) : 1;

  const imagen = archivo ? local?.archivo === archivo ? local.url : '' : imagenActual;


  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la URL de objeto se crea y se revoca en el mismo efecto (también en StrictMode); crearla en el render o con useMemo la dejaría revocada por la limpieza del montaje simulado
    if (!archivo) { setLocal(null); return; }
    const url = URL.createObjectURL(archivo);
    setLocal({ archivo, url });
    return () => URL.revokeObjectURL(url);
  }, [archivo]);


  useEffect(() => {
    if (!contenedor.current) return;
    const observer = new ResizeObserver(([entrada]) => setDisponible(entrada.contentRect.width));
    observer.observe(contenedor.current);
    return () => observer.disconnect();
  }, []);


  useEffect(() => {
    if (!destino) return;
    const doc = destino.ownerDocument;
    const sincronizarEstilos = () => sincronizarEstilosEnDocumento(doc, contenedor.current || document.documentElement);
    sincronizarEstilos();
    const estilosObserver = new MutationObserver(sincronizarEstilos);
    estilosObserver.observe(document.head, { childList: true, subtree: true, characterData: true });
    estilosObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    const medidasObserver = new ResizeObserver(() => setAlto(Math.max(80, Math.ceil(destino.getBoundingClientRect().height))));
    medidasObserver.observe(destino);
    return () => { estilosObserver.disconnect(); medidasObserver.disconnect(); };
  }, [destino]);

  return {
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
  };
}
