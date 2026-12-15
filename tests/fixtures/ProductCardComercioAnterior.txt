import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProductCardProps } from '@/types/components';
import { formatCOP } from '@/lib/utils';
import { useImagenCardGlobal } from '@/app/hooks/useImagenCardGlobal';
import { getImagenCardStyle, resolveImagenCard } from '@/app/utils/imagenCard';

export default function ProductCard({ product, onAddToCart }: ProductCardProps): React.ReactElement {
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

    return (
        // Reemplaza Card de MUI. Usamos 'group' para habilitar efectos de hover en cascada.
        <Card
            onMouseEnter={() => setIsSwatchHovered(true)} // Mantenemos este para el swatch tipográfico
            onMouseLeave={() => setIsSwatchHovered(false)}
            onClick={handleProductClick}
            className={`
                relative cursor-pointer
                w-full
                ${imagenCard.ajuste === 'completa' ? '' : 'min-h-[400px] sm:min-h-[440px] lg:min-h-[480px]'}
                flex flex-col
                overflow-visible
                border-none shadow-none
                bg-card p-0 group
            `}
        >

            {/* --- SECCIÓN IMAGEN --- */}
            <div
                style={getImagenCardStyle(imagenCard)}
                className={`
                    relative
                    overflow-hidden
                    w-full
                    flex items-center justify-center
                    bg-muted/30
                    ${imagenCard.ajuste === 'completa' ? 'min-h-[120px]' : 'h-[var(--img-h-m)] md:h-[var(--img-h-d)]'}
                `}
            >
                {/* Caja de la imagen: ancho en % de la tarjeta (centrada) y alto parametrizados */}
                {imagenCard.ajuste === 'completa' ? (
                    // Completa: usa todo el ancho de la tarjeta y toma la proporción de la foto
                    // (sin recorte, bandas ni espacio vacío); el alto parametrizado es solo el máximo.
                    // El ancho parametrizado no aplica aquí: un ancho menor dejaría barras laterales.
                    <div className="relative w-full">
                        <ImagenDinamica
                            src={product.image}
                            alt={product.name}
                            className="
                                block w-full h-auto
                                max-h-[var(--img-h-m)] md:max-h-[var(--img-h-d)]
                                object-contain object-center
                                transition-transform duration-500 ease-in-out
                                group-hover:scale-[1.05]
                            "
                            onError={handleImageError}
                        />
                    </div>
                ) : (
                    <div className="relative h-full w-[var(--img-w-m)] md:w-[var(--img-w-d)] overflow-hidden">
                        <ImagenDinamica
                            src={product.image}
                            alt={product.name}
                            className={`
                                absolute inset-0
                                w-full h-full
                                ${imagenCard.ajuste === 'contain' ? 'object-contain p-2' : 'object-cover'} object-center
                                transition-transform duration-500 ease-in-out
                                group-hover:scale-[1.05]
                                block
                            `}
                            onError={handleImageError}
                        />
                    </div>
                )}

                {/* Chip de Descuento */}
                {product.discount && (
                    <Badge
                        className="
                            absolute 
                            top-3 left-3 
                            z-20 
                            font-semibold 
                            text-xs 
                            bg-secondary/60 text-secondary-foreground 
                            hover:bg-secondary/80
                        "
                        variant="outline"
                    >
                        {`${product.discount}% de descuento`}
                    </Badge>
                )}

                {/* Swatch de Color (derecha) */}
                {product.color && (
                    <div
                        onMouseEnter={() => setIsSwatchHovered(true)}
                        onMouseLeave={() => setIsSwatchHovered(false)}
                        className="absolute top-3 right-3 z-30 flex items-center"
                    >
                        {/* Tooltip de Color (Fade y alpha) */}
                        <span
                            className={`
                                text-xs font-semibold 
                                bg-foreground/80 text-background 
                                px-2 py-1 rounded-md mr-2 
                                transition-opacity duration-300 whitespace-nowrap
                                ${isSwatchHovered ? 'opacity-100' : 'opacity-0'}
                            `}
                        >
                            {product.color}
                        </span>

                        {/* Círculo de Color */}
                        <div
                            className="w-6 h-6 rounded-full border border-border shadow-md cursor-pointer"
                            style={{ backgroundColor: product.color }}
                        />
                    </div>
                )}

                {/* Hover Actions (Botones que aparecen al hacer hover en la tarjeta) */}
                <div
                    className="
                        absolute 
                        bottom-3 left-3 right-3 
                        grid grid-cols-2 gap-2
                        transition-all duration-300 
                        opacity-100 translate-y-0
                        md:opacity-0 md:translate-y-4
                        md:group-hover:opacity-100 md:group-hover:translate-y-0
                    "
                >
                    <Button
                        onClick={handleAddToCart}
                        className="
                            min-w-0 h-auto min-h-8 px-2 py-1.5
                            whitespace-normal text-center text-xs leading-tight
                            font-semibold
                        "
                    >
                        Agregar al Carrito
                    </Button>
                    <Button
                        variant="outline"
                        onClick={handleQuickView}
                        className="
                            min-w-0 h-auto min-h-8 px-2 py-1.5
                            whitespace-normal text-center text-xs leading-tight
                            font-semibold 
                            border-border bg-card text-foreground hover:bg-muted/50
                        "
                    >
                        Ver Detalles
                    </Button>
                </div>
            </div>


            {/* --- SECCIÓN CONTENIDO (Precio y Nombre) --- */}
            <CardContent
                className="
                    min-h-[120px]
                    flex flex-col 
                    justify-center items-center 
                    text-center 
                    p-4 pt-6 
                    bg-card
                "
            >
                {/* Categoría (solo si el producto la trae) */}
                {product.category && (
                    <p className="text-xs font-normal text-muted-foreground uppercase tracking-wider mb-0.5">
                        {product.category}
                    </p>
                )}

                {/* Nombre */}
                <h3
                    title={product.name}
                    className="
                        text-base font-semibold 
                        text-foreground 
                        mb-1 
                        line-clamp-2 leading-snug
                    "
                >
                    {product.name}
                </h3>

                {/* Descripción del producto */}
                {product.description && (
                    <p
                        title={product.description}
                        className="mb-1 line-clamp-2 text-xs leading-snug text-muted-foreground"
                    >
                        {product.description}
                    </p>
                )}

                {/* Precio Original (Si existe) */}
                {product.originalPrice && (
                    <p className="text-sm text-muted-foreground line-through mt-0.5">
                        {formatCOP(product.originalPrice)}
                    </p>
                )}
                <p className="text-base font-bold text-foreground">
                    {formatCOP(product.price)}
                </p>
            </CardContent>
        </Card>
    );
}
