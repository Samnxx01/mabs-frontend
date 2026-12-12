import { useState } from 'react';
import { swalFire as Swal } from '@/lib/sweetalert';
import { toast } from 'react-toastify';
import { themeColor } from '@/app/utils/themeColors';
import type { CartItem } from '@/types/common';
import type { useCart } from '@/app/providers/CartProvider';

/**
 * Cantidades, tonos, eliminación de productos y código de descuento de la página del carrito.
 * Movido tal cual desde Carrito.tsx; el componente solo pinta.
 */
type Acciones = Pick<ReturnType<typeof useCart>, 'removeFromCart' | 'updateVariantQuantity' | 'addColorVariant' | 'aplicarDescuento' | 'removerDescuento'>;

export function useManejadoresCarrito({ removeFromCart, updateVariantQuantity, addColorVariant, aplicarDescuento, removerDescuento }: Acciones) {
  const [codigoInput, setCodigoInput] = useState('');
  const [applyingCode, setApplyingCode] = useState(false);
  const [removingProductId, setRemovingProductId] = useState<string | null>(null);
  const [pendingVariant, setPendingVariant] = useState<{ itemId: string; pantone: string } | null>(null);
  /** Aumenta cuando una cantidad escrita no se guarda, para que el campo vuelva al valor confirmado. */
  const [revisionCantidades, setRevisionCantidades] = useState(0);
  const descartarCantidadEscrita = (): void => setRevisionCantidades((revision) => revision + 1);

  const handleVariantQuantityChange = async (
    line: CartItem,
    color: NonNullable<CartItem['color']>,
    newQuantity: number,
  ): Promise<void> => {
    const key = { itemId: line.backendItemId || String(line.id), pantone: color.pantone };
    if (pendingVariant && pendingVariant.itemId === key.itemId && pendingVariant.pantone === key.pantone) {
      descartarCantidadEscrita();
      return; // ya hay una petición en curso para esta línea: ignora el clic extra
    }
    setPendingVariant(key);
    try {
      await updateVariantQuantity(line, color, newQuantity);
      if (newQuantity < 1) {
        toast.success('Tono eliminado del carrito', { autoClose: 1000 });
      } else {
        toast.success('Cantidad actualizada', { autoClose: 1000 });
      }
    } catch (err: unknown) {
      descartarCantidadEscrita();
      toast.error(err instanceof Error ? err.message : 'Error actualizando cantidad');
    } finally {
      setPendingVariant(null);
    }
  };

  const handleAddColorVariant = async (
    line: CartItem,
    color: NonNullable<CartItem['color']>,
  ): Promise<void> => {
    const key = { itemId: line.backendItemId || String(line.id), pantone: color.pantone };
    if (pendingVariant && pendingVariant.itemId === key.itemId && pendingVariant.pantone === key.pantone) return;
    setPendingVariant(key);
    try {
      await addColorVariant(line, color, 1);
      toast.success(`Se agregó ${color.name} al carrito`, { autoClose: 1500 });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error agregando el color');
    } finally {
      setPendingVariant(null);
    }
  };

  const handleRemoveGroup = async (productId: string, lines: CartItem[]): Promise<void> => {
    if (removingProductId) return; // ya hay una eliminación en curso: evita disparos duplicados
    const result = await Swal({
      title: '¿Estás seguro?',
      text: `¿Deseas eliminar ${lines[0]?.name || 'este producto'} del carrito?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: themeColor('primary'),
      cancelButtonColor: themeColor('destructive'),
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (result.isConfirmed) {
      setRemovingProductId(productId);
      try {
        for (const line of lines) {
          await removeFromCart(line.id, line.color?.pantone, line.backendItemId);
        }
        toast.success('Producto eliminado del carrito');
      } catch {
        toast.error('Error eliminando producto');
      } finally {
        setRemovingProductId(null);
      }
    }
  };

  const handleAplicarCodigo = async (): Promise<void> => {
    if (!codigoInput.trim()) return;
    setApplyingCode(true);
    try {
      await aplicarDescuento(codigoInput.trim());
      toast.success('Código de descuento aplicado');
      setCodigoInput('');
    } catch (err: unknown) {
      toast.error((err as { message?: string } | null)?.message || 'Código inválido o expirado');
    } finally {
      setApplyingCode(false);
    }
  };

  const handleRemoverCodigo = async (): Promise<void> => {
    try {
      await removerDescuento();
      toast.info('Código de descuento removido');
    } catch {
      toast.error('Error removiendo descuento');
    }
  };

  return {
    codigoInput, setCodigoInput, applyingCode, removingProductId, pendingVariant, revisionCantidades,
    handleVariantQuantityChange, handleAddColorVariant, handleRemoveGroup, handleAplicarCodigo, handleRemoverCodigo,
  };
}
