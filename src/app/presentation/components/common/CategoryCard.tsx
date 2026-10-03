import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

import type { CategoryCardProps } from '@/types/components';
import { useImagenCategoriasGlobal } from '@/app/hooks/useImagenCategoriasGlobal';
import {
  getCategoriaStyle,
  getSubcategoriaStyle,
  resolveCategoria,
  resolveSubcategoria,
  type ImagenCategoriaConfig,
  type ImagenSubcategoriaConfig,
} from '@/app/utils/imagenCategoria';

const PLACEHOLDER = 'https://placehold.co/300x300/f3f4f6/a3a3a3?text=IMG';

export default function CategoryCard({ category, variant = 'categoria' }: CategoryCardProps): React.ReactElement {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const global = useImagenCategoriasGlobal();

  const handleCategoryClick = (): void => {
    navigate(`/productos?categoria=${encodeURIComponent(category.id)}`);
  };

  const handleButtonClick = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.stopPropagation();
    handleCategoryClick();
  };

  const media = category.media;
  const isVideo = media?.tipo === 'video' && Boolean(media.url);
  const visualSrc = media?.url || category.image || PLACEHOLDER;
  const nombre = String(category.name || '').toLowerCase();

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

  // ── Subcategoría: siempre redonda, con el nombre debajo. Solo se parametriza el diámetro. ──
  if (variant === 'subcategoria') {
    const cfg = resolveSubcategoria(category.imagenCard as Partial<ImagenSubcategoriaConfig> | null, global.subcategoria);
    const mediaClass = `
      h-full w-full object-cover object-center
      transition-transform duration-500 ease-out
      group-hover:scale-[1.08]
    `;
    return (
      <div
        onClick={handleCategoryClick}
        style={getSubcategoriaStyle(cfg)}
        className="group flex cursor-pointer flex-col items-center gap-3"
      >
        <div
          className="
            relative shrink-0 overflow-hidden rounded-full
            h-[var(--sub-d-m)] w-[var(--sub-d-m)] md:h-[var(--sub-d-d)] md:w-[var(--sub-d-d)]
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
            <img src={visualSrc} alt={category.name} className={`${mediaClass} block`} onError={handleImageError} />
          )}
        </div>
        <h3
          title={category.name}
          className="max-w-[var(--sub-d-m)] truncate text-center text-sm font-semibold capitalize text-foreground md:max-w-[var(--sub-d-d)]"
        >
          {nombre}
        </h3>
      </div>
    );
  }

  // ── Categoría: tarjeta con alto, ancho (%) y ajuste parametrizables. Por defecto, el aspecto previo. ──
  const cfg: ImagenCategoriaConfig = resolveCategoria(category.imagenCard as Partial<ImagenCategoriaConfig> | null, global.categoria);
  const fija = cfg.ajuste !== 'completa';
  const mediaClass =
    cfg.ajuste === 'cover'
      ? 'absolute inset-0 h-full w-full object-cover object-center'
      : cfg.ajuste === 'completa'
        ? 'block h-auto w-full max-h-[var(--cat-h-m)] md:max-h-[var(--cat-h-d)] object-contain object-center'
        : 'h-full w-full max-h-[80%] max-w-[80%] object-contain object-center';

  return (
    <Card
      onClick={handleCategoryClick}
      style={getCategoriaStyle(cfg)}
      className={`
        relative cursor-pointer
        w-full
        ${fija ? 'h-[var(--cat-h-m)] md:h-[var(--cat-h-d)]' : ''}
        flex flex-col
        overflow-hidden
        border-none shadow-none
        items-center justify-center
        bg-muted/50
        transition-all duration-300 ease-in-out
        hover:translate-y-[-2px] hover:shadow-xl
        group
      `}
    >
      <div
        className={`relative flex w-full items-center justify-center ${fija ? 'h-full' : ''} ${cfg.ajuste === 'contain' ? 'p-6' : ''}`}
      >
        <div
          className={`relative flex items-center justify-center w-[var(--cat-w-m)] md:w-[var(--cat-w-d)] ${fija ? 'h-full' : ''} ${cfg.ajuste === 'cover' ? 'overflow-hidden' : ''}`}
        >
          {isVideo ? (
            <video
              ref={videoRef}
              src={visualSrc}
              className={`${mediaClass} ${cfg.ajuste === 'contain' ? 'object-cover rounded-md' : ''} transition-transform duration-500 ease-out group-hover:scale-[1.05]`}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              onError={handleVideoError}
            />
          ) : (
            <img
              src={visualSrc}
              alt={category.name}
              className={`${mediaClass} transition-transform duration-500 ease-out group-hover:scale-[1.05] block`}
              onError={handleImageError}
            />
          )}
        </div>

        <div
          className="
            absolute inset-0
            bg-gradient-to-t from-black/40 to-transparent/50
            flex flex-col justify-end
            p-4
            pointer-events-none
          "
        >
          <div className="flex justify-between items-center w-full pointer-events-auto">
            <h3 className="text-base text-white font-semibold drop-shadow-md capitalize">
              {nombre}
            </h3>
            <Button
              onClick={handleButtonClick}
              variant="default"
              size="icon"
              className="
                h-7 w-7 p-0 rounded-full
                border border-input
                transition-all duration-300
                hover:scale-[1.1]
              "
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
