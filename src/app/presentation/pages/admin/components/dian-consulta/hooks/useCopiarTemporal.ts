import { useState } from 'react';

/** Copia un texto y deja el indicador "copiado" encendido dos segundos. */
export function useCopiarTemporal(texto: string) {
  const [copied, setCopied] = useState(false);

  const copiar = (): void => {
    navigator.clipboard.writeText(texto);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return { copied, copiar };
}
