import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import './imagenDinamica.css';

type Props = ImgHTMLAttributes<HTMLImageElement>;

function ImagenConEstado({ onLoad, onError, className = '', ...props }: Props) {
  const image = useRef<HTMLImageElement>(null);
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'error'>('cargando');

  useEffect(() => {
    const element = image.current;
    if (element?.complete && element.currentSrc) {
      setEstado(element.naturalWidth > 0 ? 'lista' : 'error');
    }
  }, []);

  return (
    <img
      {...props}
      ref={image}
      className={`imagen-dinamica ${className}`}
      data-imagen-estado={estado}
      aria-busy={estado === 'cargando'}
      onLoad={(event) => {
        setEstado('lista');
        onLoad?.(event);
      }}
      onError={(event) => {
        const element = event.currentTarget;
        const previousSrc = element.src;
        onError?.(event);
        // Conserva los reemplazos de imagen que ya define cada pantalla.
        setEstado(element.src !== previousSrc ? 'cargando' : 'error');
      }}
    />
  );
}

/** Reinicia el indicador al cambiar la imagen, sin alterar sus dimensiones. */
export default function ImagenDinamica(props: Props) {
  return <ImagenConEstado key={`${props.src ?? ''}|${props.srcSet ?? ''}`} {...props} />;
}
