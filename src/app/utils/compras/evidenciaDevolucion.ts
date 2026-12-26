/**
 * Validación previa (inmediata) del archivo de evidencia de una devolución: PNG, JPG o PDF y máximo 5 MB.
 * La barrera real es el backend, que reconoce el tipo por la firma de bytes; esto solo evita subir algo que va a rechazar.
 * Puro: sin React ni HTTP.
 * EN: Client-side precheck of a purchase-return evidence file.
 */

/** Tipos aceptados (deben coincidir con el backend). */
export const TIPOS_EVIDENCIA: readonly string[] = ['image/png', 'image/jpeg', 'application/pdf'];

/** Valor del atributo `accept` del input de archivo. */
export const ACCEPT_EVIDENCIA = 'image/png,image/jpeg,application/pdf,.png,.jpg,.jpeg,.pdf';

/** Tamaño máximo por evidencia. */
export const MAX_EVIDENCIA_BYTES = 5 * 1024 * 1024;

/** Máximo de evidencias por devolución. */
export const MAX_EVIDENCIAS = 5;

/**
 * @param archivo Archivo elegido (o null). @param actuales Evidencias ya adjuntas.
 * @returns Mensaje de error o null si se puede subir.
 */
export function validarArchivoEvidencia(archivo: { name: string; size: number; type: string } | null, actuales = 0): string | null {
  if (!archivo) return 'Elija un archivo PNG, JPG o PDF.';
  if (actuales >= MAX_EVIDENCIAS) return `La devolución ya tiene el máximo de ${MAX_EVIDENCIAS} evidencias.`;
  const extensionValida = /\.(png|jpe?g|pdf)$/i.test(archivo.name);
  if (!TIPOS_EVIDENCIA.includes(archivo.type) && !extensionValida) return 'La evidencia debe ser una imagen PNG o JPG, o un PDF.';
  if (archivo.size <= 0) return 'El archivo está vacío.';
  if (archivo.size > MAX_EVIDENCIA_BYTES) return 'La evidencia supera 5 MB.';
  return null;
}
