import { urlReproductorYoutube } from '@/app/utils/youtube';

/** Reproductor de YouTube en 16:9; no muestra nada si el enlace está vacío o no es de YouTube. */
export default function VideoYoutube({ url, titulo }: { url?: string; titulo: string }) {
    const src = urlReproductorYoutube(url);
    if (!src) return null;

    return (
        <div className="mx-auto aspect-video w-full max-w-3xl overflow-hidden rounded-xl bg-muted shadow-2xl">
            <iframe
                src={src}
                title={titulo}
                className="h-full w-full border-0"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
            />
        </div>
    );
}
