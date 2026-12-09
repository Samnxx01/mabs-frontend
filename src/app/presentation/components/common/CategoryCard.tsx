import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React, { useRef } from 'react';
import { Silueta } from '@/app/presentation/components/common/Precarga';
import { useNavigate } from 'react-router-dom';

import type { CategoryCardProps } from '@/types/components';
import { useImagenCategoriasGlobal } from '@/app/hooks/useImagenCategoriasGlobal';
import {
  getCircularStyle,
  resolveImagen,
  type ImagenCircularConfig,
} from '@/app/utils/imagenCategoria';

const PLACEHOLDER = 'https://placehold.co/300x300/f3f4f6/a3a3a3?text=IMG';

/**
 * Categoría padre o subcategoría: siempre un círculo con el nombre debajo. Cada variante tiene su
 * propio diámetro global y su propio override por ítem, independientes entre sí.
 */
/** Silueta con el mismo diámetro y alto que una categoría, para reservar su espacio mientras se consulta. */
export function CategoryCardSkeleton(): React.ReactElement {
  const global = useImagenCategoriasGlobal();
  return (
    <div style={getCircularStyle(global.categoria)} className="flex flex-col items-center gap-3" aria-hidden="true">
      <Silueta className="h-[var(--circ-d-m)] w-[var(--circ-d-m)] shrink-0 !rounded-full md:h-[var(--circ-d-d)] md:w-[var(--circ-d-d)]" />
      <Silueta className="h-6 w-24" />
    </div>
  );
}

export default function CategoryCard({ category, variant = 'categoria' }: CategoryCardProps): React.ReactElement {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const global = useImagenCategoriasGlobal();

  const handleCategoryClick = (): void => {
    navigate(`/productos?categoria=${encodeURIComponent(category.id)}`);
  };

  const media = category.media;
  const isVideo = media?.tipo === 'video' && Boolean(media.url);
  const visualSrc = media?.url || category.image || PLACEHOLDER;
  const cfg = resolveImagen(
    variant,
    category.imagenCard as Partial<ImagenCircularConfig> | null,
    global[variant],
  );

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>): void => {
    const target = e.target as HTMLImageElement;
    target.onerror = null;
    target.src = PLACEHOLDER;
  };

  const handleVideoError = (): void => {
    if (videoRef.current) {
      videoRef.current.style.display = 'none';
    }
  };

  const mediaClass = `
    h-full w-full object-cover object-center
    transition-transform duration-500 ease-out
    group-hover:scale-[1.08]
  `;

  return (
    <div
      onClick={handleCategoryClick}
      style={getCircularStyle(cfg)}
      className="group flex cursor-pointer flex-col items-center gap-3"
    >
      <div
        className="
          relative shrink-0 overflow-hidden rounded-full
          h-[var(--circ-d-m)] w-[var(--circ-d-m)] md:h-[var(--circ-d-d)] md:w-[var(--circ-d-d)]
          bg-muted/50 shadow-md
          transition-all duration-300 ease-in-out
          group-hover:-translate-y-0.5 group-hover:shadow-xl
        "
      >
        {isVideo ? (
          <video
            ref={videoRef}
            src={visualSrc}
            className={mediaClass}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            onError={handleVideoError}
          />
        ) : (
          <ImagenDinamica src={visualSrc} alt={category.name} className={`${mediaClass} block`} onError={handleImageError} />
        )}
      </div>
      <h3
        title={category.name}
        className={`max-w-[var(--circ-d-m)] truncate text-center font-semibold capitalize text-foreground md:max-w-[var(--circ-d-d)] ${
          variant === 'categoria' ? 'text-base' : 'text-sm'
        }`}
      >
        {String(category.name || '').toLowerCase()}
      </h3>
    </div>
  );
}
