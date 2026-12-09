import React from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { totalGrupoCarrito } from '@/app/services/carrito/totalesCarrito';
import { alertaDeLineas, hayLineaSinDisponibilidad, maximoCantidadLinea } from '@/app/services/carrito/resumenCarrito';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import CartItemVariantQuantities from '@/app/presentation/components/carrito/CartItemVariantQuantities';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCOP } from '@/lib/utils';
import type { useCart } from '@/app/providers/CartProvider';
import type { CartItem } from '@/types/common';

type Carrito = ReturnType<typeof useCart>;
type Color = NonNullable<CartItem['color']>;

interface CartProductGroupRowProps {
  lines: CartItem[];
  name: string;
  image: string;
  removing: boolean;
  alertas: Carrito['alertas'];
  /** Cambia cuando una cantidad no se pudo guardar: los campos vuelven a mostrar el valor confirmado. */
  revisionCantidades: number;
  getAvailableColors: Carrito['getAvailableColors'];
  onRemove: () => void;
  onQuantityChange: (line: CartItem, color: Color, newQuantity: number) => void;
  onAddColor: (line: CartItem, color: Color) => void;
}

/**
 * Fila de un producto del carrito con sus tonos y cantidades. Vive fuera de la página para que React la actualice
 * en lugar de volver a montarla en cada cambio de estado.
 */
export default function CartProductGroupRow({
  lines, name, image, removing, alertas, revisionCantidades, getAvailableColors, onRemove, onQuantityChange, onAddColor,
}: CartProductGroupRowProps): React.ReactElement {
  const groupTotal = totalGrupoCarrito(lines);
  const stockAlert = hayLineaSinDisponibilidad(lines);
  const alerta = alertaDeLineas(alertas, lines);
  return (
    <div className="p-4 flex items-start sm:items-center gap-4 border-b border-border last:border-b-0 hover:bg-muted/50 transition-colors">
      <ImagenDinamica
        src={image}
        alt={name}
        className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
        onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
          const t = e.target as HTMLImageElement;
          t.onerror = null;
          t.src = 'https://placehold.co/80x80/f3f4f6/a3a3a3?text=IMG';
        }}
      />

      <div className="flex-1 space-y-1 sm:space-y-0 sm:flex sm:justify-between sm:items-center">
        <div>
          <h3 className="text-base font-semibold">{name}</h3>
          {stockAlert && (
            <Badge variant="destructive" className="text-xs mt-1">Stock insuficiente</Badge>
          )}
          {lines[0]?.purchaseLimit != null ? (
            <p className="text-xs text-muted-foreground">Cantidad máxima por compra: {lines[0].purchaseLimit}</p>
          ) : lines[0]?.stock != null ? (
            <p className="text-xs text-muted-foreground">Disponible para venta: {lines[0].stock}</p>
          ) : null}
          {alerta && (
            <p className="text-xs text-primary mt-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> {alerta.mensaje}
            </p>
          )}
          <div className="mt-2 space-y-2">
            {lines.map((line) => (
              <CartItemVariantQuantities
                key={line.backendItemId || `${line.id}-${line.color?.pantone || 'default'}`}
                item={line}
                max={maximoCantidadLinea(line)}
                revision={revisionCantidades}
                onQuantityChange={(color, newQuantity) => onQuantityChange(line, color, newQuantity)}
                availableColors={getAvailableColors(line.id)}
                onAddColor={(color) => onAddColor(line, color)}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mt-2 sm:mt-0">
          <div className="flex items-center gap-2">
            <p className="text-base font-bold w-24 text-right">
              {formatCOP(groupTotal)}
            </p>
            <Button
              variant="ghost" size="icon"
              className="text-destructive hover:bg-destructive/10 h-8 w-8"
              disabled={removing}
              onClick={onRemove}
            >
              {removing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
