import { useEffect, useRef, useState } from 'react';

import { Props } from './bannerLivePreviewTipos';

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
    const sincronizarEstilos = () => {
      doc.head.querySelectorAll('[data-banner-style]').forEach(nodo => nodo.remove());
      document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach(nodo => {
        const copia = nodo.cloneNode(true) as HTMLElement;
        copia.setAttribute('data-banner-style', '');
        if (nodo instanceof HTMLLinkElement) (copia as HTMLLinkElement).href = nodo.href;
        doc.head.appendChild(copia);
      });
      doc.documentElement.className = document.documentElement.className;
      const estilos = getComputedStyle(contenedor.current || document.documentElement);
      for (const propiedad of estilos) {
        if (propiedad.startsWith('--')) doc.documentElement.style.setProperty(propiedad, estilos.getPropertyValue(propiedad));
      }
      doc.body.style.fontFamily = estilos.fontFamily;
    };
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
