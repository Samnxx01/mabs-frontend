import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProductCardProps } from '@/types/components';
import { useImagenCardGlobal } from '@/app/hooks/useImagenCardGlobal';
import { resolveImagenCard } from '@/app/utils/imagenCard';
/** Estado y acciones de la tarjeta; conserva efectos y eventos de la vista original. */
export function useProductCard({ product, onAddToCart }: ProductCardProps) {
    // Eliminamos useTheme, isHovered, isSwatchHovered, y el manejo manual de onMouseEnter/onMouseLeave 
    // en el componente principal, usando clases CSS de Tailwind group/group-hover.

    // Mantenemos el estado de hover para el swatch si es necesario, pero simplificamos la lógica visual.
    const [isSwatchHovered, setIsSwatchHovered] = useState<boolean>(false);
    const navigate = useNavigate();
    // Tamaño de imagen: override del producto o, si no tiene, el global del catálogo.
    const imagenCardGlobal = useImagenCardGlobal();
    const imagenCard = resolveImagenCard(product.imagenCard, imagenCardGlobal);

    const handleProductClick = (): void => {
        navigate(`/producto/${product.id}`);
    };

    const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>): void => {
        e.stopPropagation();
        if (typeof onAddToCart === 'function') {
            onAddToCart(product);
        }
    };

    const handleQuickView = (e: React.MouseEvent<HTMLButtonElement>): void => {
        e.stopPropagation();
        console.log('Quick view:', product.id);
        navigate(`/producto/${product.id}`);
    };

    const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>): void => {
        const target = e.target as HTMLImageElement;
        target.onerror = null;
        target.src = "https://placehold.co/400x320/f3f4f6/a3a3a3?text=IMG";
    };
  return { isSwatchHovered, setIsSwatchHovered, imagenCard, handleProductClick, handleAddToCart, handleQuickView, handleImageError };
}
