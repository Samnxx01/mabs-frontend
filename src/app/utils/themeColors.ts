/**
 * Color vigente de un token de la paleta parametrizada (variables CSS `--primary`, `--destructive`, …).
 * Sirve para librerías que reciben un color como texto (p. ej. los botones de SweetAlert), de modo que
 * no haya hex quemados y el color siga a la paleta que el admin configuró.
 */
export const themeColor = (token: string, alpha?: number): string => {
  const valor = typeof window === 'undefined'
    ? ''
    : getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim();
  if (!valor) return `hsl(var(--${token})${alpha !== undefined ? ` / ${alpha}` : ''})`;
  return `hsl(${valor}${alpha !== undefined ? ` / ${alpha}` : ''})`;
};
