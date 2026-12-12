/** Copia el texto al portapapeles del navegador. La promesa se rechaza si el navegador no lo permite. */
export const copiarAlPortapapeles = (texto: string): Promise<void> => navigator.clipboard.writeText(texto);
