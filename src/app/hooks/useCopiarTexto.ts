/**
 * Copia un texto al portapapeles y marca el éxito durante dos segundos.
 */
import { useState } from 'react';

export function useCopiarTexto(texto: string) {
  const [copied, setCopied] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* sin permiso de portapapeles: no se marca como copiado */
    }
  };

  return { copied, copiar };
}
