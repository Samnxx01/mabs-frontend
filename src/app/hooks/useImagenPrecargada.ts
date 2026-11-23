import { useEffect, useState } from 'react';
import { precargarImagen } from '@/app/utils/precargarImagen';
/** El fondo solo se aplica despues de descargar y decodificar. */
export function useImagenPrecargada(url: string | null | undefined): string {
    const [lista, setLista] = useState('');
    useEffect(() => {
        let vigente = true;
        if (url) void precargarImagen(url).then(valor => { if (vigente) setLista(valor); }).catch(() => { if (vigente) setLista(''); });
        return () => { vigente = false; };
    }, [url]);
    return url && lista === url ? lista : '';
}
