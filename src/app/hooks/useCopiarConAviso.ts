import { toast } from 'react-toastify';
import { copiarAlPortapapeles } from '@/app/services/portapapeles/copiarAlPortapapeles';

/** Devuelve una función que copia un valor y avisa si se pudo, usando la etiqueta indicada en el mensaje. */
export function useCopiarConAviso() {
    return (valor: string, etiqueta: string): void => {
        copiarAlPortapapeles(valor)
            .then(() => toast.success(`${etiqueta} copiado correctamente.`))
            .catch(() => toast.error(`No fue posible copiar ${etiqueta.toLowerCase()}.`));
    };
}
