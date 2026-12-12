import { toast } from 'react-toastify';

/**
 * Copia un texto al portapapeles y avisa el resultado.
 *
 * @param texto Contenido a copiar.
 * @param exito Aviso cuando se copia.
 * @param error Aviso cuando el navegador no lo permite.
 */
export async function copiarConAviso(texto: string, exito: string, error: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(texto);
    toast.success(exito);
  } catch {
    toast.error(error);
  }
}

/** Copia un valor nombrándolo en el aviso, p. ej. "Enlace copiado correctamente." */
export function copiarValor(value: string, label: string): Promise<void> {
  return copiarConAviso(value, `${label} copiado correctamente.`, `No fue posible copiar ${label.toLowerCase()}.`);
}
