import { useRef } from 'react';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { urlImagenBanner } from '@/app/services/modeloNegocioService';
import { useSubirImagenBanner } from '../hooks/useSubirImagenBanner';

interface Props {
    /** Ruta guardada; vacía = se muestra la imagen por defecto. */
    imagen: string;
    imagenRespaldo: string;
    onCambiar: (imagen: string) => void;
}

/** Vista previa de la imagen del banner con botones para subir otra o volver a la de por defecto. */
export default function CampoImagenBanner({ imagen, imagenRespaldo, onCambiar }: Props) {
    const selector = useRef<HTMLInputElement>(null);
    const { subiendo, subir } = useSubirImagenBanner(onCambiar);

    return (
        <div className="flex flex-wrap items-center gap-3">
            <ImagenDinamica src={urlImagenBanner(imagen || imagenRespaldo)} alt="Imagen del banner"
                className="h-24 w-40 rounded-md border object-cover" />
            <input ref={selector} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                onChange={(e) => {
                    const archivo = e.target.files?.[0];
                    // Se limpia para poder elegir otra vez el mismo archivo.
                    e.target.value = '';
                    if (archivo) void subir(archivo);
                }} />
            <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" disabled={subiendo} onClick={() => selector.current?.click()}>
                        {subiendo ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}
                        {subiendo ? 'Subiendo…' : 'Subir imagen'}
                    </Button>
                    {imagen ? (
                        <Button type="button" size="sm" variant="ghost" disabled={subiendo} onClick={() => onCambiar('')}>
                            <Trash2 className="mr-1 h-4 w-4" /> Quitar
                        </Button>
                    ) : null}
                </div>
                <p className="text-xs text-muted-foreground">JPG, PNG o WEBP de máximo 5 MB.</p>
            </div>
        </div>
    );
}
