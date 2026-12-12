import { type ImgHTMLAttributes } from 'react';
import { useEstadoCargaImagen } from '@/app/hooks/useEstadoCargaImagen';
import './imagenDinamica.css';
type Props = ImgHTMLAttributes<HTMLImageElement>;
function ImagenConEstado({ onLoad, onError, className = '', ...props }: Props) {
  const { image, estado, alCargar, alFallar } = useEstadoCargaImagen(onLoad, onError);
  return <img {...props} decoding={props.decoding ?? 'async'} ref={image}
    className={'imagen-dinamica ' + className} data-imagen-estado={estado} aria-busy={estado === 'cargando'}
    onLoad={alCargar}
    onError={alFallar} />;
}
export default function ImagenDinamica(props: Props) {
  return <ImagenConEstado key={(props.src ?? '') + '|' + (props.srcSet ?? '')} {...props} />;
}
