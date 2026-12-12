import { useEffect, useState } from 'react';
import ImagenDinamica from './ImagenDinamica';

/** Libera la URL temporal al cambiar el archivo o cerrar el formulario. */
export default function ArchivoVistaPrevia({ file, url, alt = 'Vista previa' }: { file?: File | null; url?: string; alt?: string }) {
  const [local, setLocal] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la URL de objeto se crea y se revoca en el mismo efecto (también en StrictMode); crearla en el render o con useMemo la dejaría revocada por la limpieza del montaje simulado
    if (!file || !/^(image|video)\//.test(file.type)) { setLocal(null); return; }
    const objectUrl = URL.createObjectURL(file);
    setLocal({ file, url: objectUrl });
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  const src = file ? (local?.file === file ? local.url : '') : url;
  if (!src) return <div className="flex h-full items-center justify-center text-sm text-muted-foreground">{file?.name || 'Selecciona una imagen'}</div>;
  return file?.type.startsWith('video/')
    ? <video src={src} controls className="h-full w-full object-contain" />
    : <ImagenDinamica src={src} alt={alt} className="h-full w-full rounded object-contain" />;
}
