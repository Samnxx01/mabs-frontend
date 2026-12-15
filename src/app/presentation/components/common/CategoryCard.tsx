import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';
import { useCategoryCard } from '@/app/hooks/productos/publico/useCategoryCard';


import type { CategoryCardProps } from '@/types/components';

import { getCircularStyle } from '@/app/utils/imagenCategoria';



/**
 * Categoría padre o subcategoría: siempre un círculo con el nombre debajo. Cada variante tiene su
 * propio diámetro global y su propio override por ítem, independientes entre sí.
 */
export default function CategoryCard({ category, variant = 'categoria' }: CategoryCardProps): React.ReactElement {
  const { videoRef, handleCategoryClick, isVideo, visualSrc, cfg, handleImageError, handleVideoError, mediaClass } = useCategoryCard({ category, variant });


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
