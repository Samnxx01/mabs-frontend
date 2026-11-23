import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import { decodificarImagen } from '@/app/utils/precargarImagen';
import './imagenDinamica.css';
type Props = ImgHTMLAttributes<HTMLImageElement>;
function ImagenConEstado({ onLoad, onError, className = '', ...props }: Props) {
  const image = useRef<HTMLImageElement>(null);
  const version = useRef(0);
  const montada = useRef(true);
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'error'>('cargando');
  const preparar = async (element: HTMLImageElement) => {
    const intento = ++version.current;
    const origen = element.currentSrc || element.src;
    setEstado('cargando');
    try {
      await decodificarImagen(element);
      if (montada.current && intento === version.current && origen === (element.currentSrc || element.src)) setEstado('lista');
    } catch {
      if (montada.current && intento === version.current && origen === (element.currentSrc || element.src)) setEstado('error');
    }
  };
  useEffect(() => {
    montada.current = true;
    const element = image.current;
    if (element?.complete && (element.currentSrc || element.src)) void preparar(element);
    return () => { montada.current = false; version.current++; };
  }, []);
  return <img {...props} decoding={props.decoding ?? 'async'} ref={image}
    className={'imagen-dinamica ' + className} data-imagen-estado={estado} aria-busy={estado === 'cargando'}
    onLoad={event => { const element = event.currentTarget; onLoad?.(event); if (element.complete) void preparar(element); }}
    onError={event => {
      version.current++;
      const element = event.currentTarget;
      const anterior = element.src;
      onError?.(event);
      setEstado(element.src !== anterior ? 'cargando' : 'error');
    }} />;
}
export default function ImagenDinamica(props: Props) {
  return <ImagenConEstado key={(props.src ?? '') + '|' + (props.srcSet ?? '')} {...props} />;
}
