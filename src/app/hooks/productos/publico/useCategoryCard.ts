import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CategoryCardProps } from '@/types/components';
import { useImagenCategoriasGlobal } from '@/app/hooks/useImagenCategoriasGlobal';
import { resolveImagen, type ImagenCircularConfig } from '@/app/utils/imagenCategoria';
const PLACEHOLDER = 'https://placehold.co/300x300/f3f4f6/a3a3a3?text=IMG';
/** Estado y acciones de la tarjeta; conserva efectos y eventos de la vista original. */
export function useCategoryCard({ category, variant = 'categoria' }: CategoryCardProps) {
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
  return { videoRef, handleCategoryClick, isVideo, visualSrc, cfg, handleImageError, handleVideoError, mediaClass };
}
