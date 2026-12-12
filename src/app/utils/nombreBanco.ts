// Nombre corto y legible de una entidad bancaria para mostrar en selectores.

/** Quita las aclaraciones legales ("en adelante...", "compañía de financiamiento...") del nombre. */
export const nombreBancoVisible = (nombreCorto?: string | null, nombre = ''): string => {
  const valor = String(nombreCorto || nombre).trim();
  return valor
    .replace(/\s*\(en adelante.*$/i, '')
    .replace(/\s+COMPAÑ[IÍ]A\s+DE\s+FINANCIAMIENTO.*$/i, '')
    .replace(/\s*,\s*(?:pudiendo|podrá).*$/i, '')
    .trim() || valor;
};
