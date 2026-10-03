import { swalFire as Swal } from '@/lib/sweetalert';

/**
 * Pide confirmación antes de cerrar sesión. Compartido por el navbar público,
 * el header admin y el sidebar admin para que la alerta sea la misma en todos lados.
 * Devuelve true si el usuario confirma.
 */
export const confirmarCerrarSesion = async (): Promise<boolean> => {
  // El disparador suele vivir dentro de un DropdownMenu de Radix. Esperar a que ese
  // menú cierre evita que SweetAlert aplique aria-hidden mientras el foco
  // todavía permanece en un descendiente del contenedor principal.
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  await new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });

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
