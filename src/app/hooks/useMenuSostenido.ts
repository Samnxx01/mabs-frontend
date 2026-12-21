import { useCallback, useState } from 'react';

/**
 * Apertura de un menú de Radix que se sostiene cuando la ventana pierde el foco.
 *
 * Radix cierra el menú con `window.blur` (cambiar de ventana, hacer un recorte). Ese cierre se
 * ignora; clic fuera, Escape y elegir una opción ocurren con el documento enfocado y lo cierran
 * como siempre.
 *
 * @returns Estado de apertura y manejador para `open` y `onOpenChange` de `DropdownMenu`.
 */
export function useMenuSostenido(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState<boolean>(false);

  const handleOpenChange = useCallback((nextOpen: boolean): void => {
    if (!nextOpen && !document.hasFocus()) return;
    setOpen(nextOpen);
  }, []);

  return [open, handleOpenChange];
}
