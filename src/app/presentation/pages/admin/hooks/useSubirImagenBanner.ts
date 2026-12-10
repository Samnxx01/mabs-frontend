import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { subirImagenBanner } from '@/app/services/modeloNegocioService';

const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

/** Sube la imagen del banner y entrega la ruta guardada; avisa los errores por toast. */
export function useSubirImagenBanner(onSubida: (ruta: string) => void) {
    const [subiendo, setSubiendo] = useState(false);
    // Al terminar la subida se usa el callback vigente, para no pisar lo escrito mientras tanto.
    const alSubir = useRef(onSubida);
    alSubir.current = onSubida;

    const subir = async (archivo: File) => {
        if (!TIPOS.includes(archivo.type)) {
            toast.warning('La imagen debe ser JPG, PNG o WEBP.');
            return;
        }
        if (archivo.size > MAX_BYTES) {
            toast.warning('La imagen supera 5 MB.');
            return;
        }
        setSubiendo(true);
        try {
            alSubir.current(await subirImagenBanner(archivo));
            toast.success('Imagen subida. Guarda los cambios para publicarla.');
        } catch (e) {
            toast.error(e instanceof Error && e.message ? e.message : 'No se pudo subir la imagen.');
        } finally {
            setSubiendo(false);
        }
    };

    return { subiendo, subir };
}
