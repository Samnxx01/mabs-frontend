import Precarga from '@/app/presentation/components/common/Precarga';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import CartQuantityInput from '@/app/presentation/components/carrito/CartQuantityInput';
import { ShoppingCart, Heart, Check, ArrowLeft } from 'lucide-react';
import carritoService from '@/app/services/carritoService';
import { formatCOP } from '@/lib/utils';
import { IMAGEN_PRODUCTO_PLACEHOLDER, categoriaLabel } from '@/app/services/productoDetalleVista';
import { useDetalleProducto } from './hooks/useDetalleProducto';

/** APIs ejecutadas por CartProvider desde las acciones de este componente. */
export const consumidoresApi = { agregarAlCarrito: carritoService.agregarItem };

/** Ficha pública de un producto; la carga y las acciones viven en `useDetalleProducto`. */
export default function DetalleProducto(): React.ReactElement {
  const {
    producto,
    productoCard,
    loading,
    descripcionCompleta,
    imagenes,
    colores,
    selectedImage,
    setSelectedImage,
    selectedColor,
    setSelectedColor,
    quantity,
    setQuantity,
    isAdded,
    isAdding,
    handleAddToCart,
    volver,
  } = useDetalleProducto();

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>): void => {
    const target = e.target as HTMLImageElement;
    target.onerror = null;
    target.src = IMAGEN_PRODUCTO_PLACEHOLDER;
  };

  if (loading) {
    return <Precarga mensaje="Cargando producto" />;
  }

  if (!producto || !productoCard) {
    return <div className="container max-w-7xl mx-auto px-4 py-12">Producto no encontrado.</div>;
  }

  return (
    <div className="py-8 md:py-16 bg-background">
      <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Button variant="ghost" className="mb-4 gap-2" onClick={volver}>
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 bg-card shadow-xl rounded-xl p-4 sm:p-6 md:p-8 border border-border">
          <div>
            <div className="w-full h-[300px] sm:h-[400px] md:h-[500px] rounded-lg overflow-hidden mb-4 bg-muted/50">
              <ImagenDinamica
                src={selectedImage}
                alt={productoCard.name}
                className="w-full h-full object-contain transition-transform duration-300 ease-in-out hover:scale-[1.03]"
                onError={handleImageError}
              />
            </div>

            {imagenes.length > 1 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {imagenes.slice(0, 8).map((img, index) => (
                  <ImagenDinamica
                    key={`${img}-${index}`}
                    src={img}
                    alt={`${productoCard.name} ${index + 1}`}
                    onClick={() => setSelectedImage(img)}
                    className={`w-full h-16 md:h-24 object-cover rounded-lg cursor-pointer border-2 transition-all ${
                      selectedImage === img ? 'border-primary shadow-md' : 'border-border/50 hover:border-border'
                    }`}
                    onError={handleImageError}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <Badge className="text-xs uppercase bg-secondary text-secondary-foreground">
              {categoriaLabel(producto)}
            </Badge>

            <h1 className="text-3xl md:text-4xl font-extrabold leading-tight text-foreground">
              {productoCard.name}
            </h1>

            <p className="text-3xl font-bold text-primary">
              {formatCOP(productoCard.price)}
            </p>

            <Separator />

            {colores.length > 0 && (
              <div>
                <p className="text-lg font-semibold mb-2 text-foreground">
                  Color: <span className="font-normal text-muted-foreground">{selectedColor?.nombre}</span>
                </p>
                <div className="flex flex-wrap gap-3">
                  {colores.map((color) => (
                    <button
                      key={`${color.nombre}-${color.valor}`}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`w-9 h-9 rounded-full cursor-pointer border-2 transition-all flex items-center justify-center ${
                        selectedColor?.valor === color.valor ? 'ring-2 ring-offset-2 ring-primary border-primary' : 'border-border'
                      }`}
                      style={{ backgroundColor: color.valor }}
                      title={color.nombre}
                    >
                      {selectedColor?.valor === color.valor && <Check className="w-4 h-4 text-background drop-shadow-md" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {descripcionCompleta ? (
              <div className="space-y-2">
                <h2 className="text-lg font-semibold text-foreground">Descripcion</h2>
                <p className="text-base text-muted-foreground whitespace-pre-line leading-relaxed">
                  {descripcionCompleta}
                </p>
              </div>
            ) : (
              <p className="text-base text-muted-foreground italic">
                Sin descripcion disponible.
              </p>
            )}

            <Separator />

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <CartQuantityInput
                value={quantity}
                onChange={setQuantity}
                min={1}
              />

              <Button
                onClick={() => { void handleAddToCart(); }}
                size="lg"
                className={`flex-1 py-2 text-base font-semibold transition-all duration-300 ${
                  isAdded ? 'bg-success hover:bg-success text-success-foreground' : ''
                }`}
                disabled={isAdded || isAdding}
              >
                {isAdded ? <Check className="w-5 h-5 mr-2" /> : <ShoppingCart className="w-5 h-5 mr-2" />}
                {isAdding ? 'Agregando...' : isAdded ? 'Agregado' : 'Agregar al Carrito'}
              </Button>

              <Button variant="outline" size="icon" className="h-10 w-10 rounded-lg hover:border-button hover:text-button-foreground transition-colors">
                <Heart className="w-5 h-5" />
              </Button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
