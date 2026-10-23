/**
 * Espera a que Radix termine de cerrar el menú/panel modal que disparó la acción: mientras está
 * abierto o cerrándose deja `pointer-events: none` en <body> y el foco dentro de su contenido.
 * Tope de seguridad para no bloquear la alerta si algo lo mantiene.
 */
const esperarQueRadixLibere = async (maxMs = 600): Promise<void> => {
  const inicio = performance.now();
  await new Promise<void>((resolve) => {
    const revisar = (): void => {
      const bloqueado = document.body.style.pointerEvents === 'none';
      if (!bloqueado || performance.now() - inicio > maxMs) {
        resolve();
        return;
      }
      window.requestAnimationFrame(revisar);
    };
    window.requestAnimationFrame(revisar);
  });
};

/**
 * Pide confirmación antes de cerrar sesión. Compartido por el navbar público,
 * el header admin y el sidebar admin para que la alerta sea la misma en todos lados.
 * Devuelve true si el usuario confirma.
 */
export const confirmarCerrarSesion = async (): Promise<boolean> => {
  // El disparador suele vivir dentro de un DropdownMenu o un panel lateral de Radix.
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  await esperarQueRadixLibere();
  const { swalFire: Swal } = await import('@/lib/sweetalert');

  const result = await Swal({
    title: 'Cerrar sesión',
    text: '¿Estás seguro de que quieres cerrar sesión?',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Sí, cerrar sesión',
    cancelButtonText: 'Cancelar',
    returnFocus: false,
  });
  return result.isConfirmed;
};
