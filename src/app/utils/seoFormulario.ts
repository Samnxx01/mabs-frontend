/** Reglas puras de SEO. Conserva límites y mensajes del formulario existente. */
export const aTexto = (rutas: string[]) => rutas.join('\n');
export const aLista = (texto: string) => texto.split(/[\n,]/).map((r) => r.trim()).filter(Boolean);

export const MAX_TITULO = 70;
export const MAX_DESCRIPCION = 200;
export const MAX_RUTAS = 50;
const RUTA_VALIDA = /^\/[^\s<>"']{0,199}$/;
const CODIGO_VALIDO = /^[A-Za-z0-9_-]{0,200}$/;

const dominioValido = (valor: string): boolean => {
    if (!valor.trim()) return true;
    try { return ['http:', 'https:'].includes(new URL(valor.trim()).protocol); } catch { return false; }
};


interface DatosSeo {
    siteUrl: string; titulo: string; descripcion: string; google: string; bing: string; publicas: string; bloqueadas: string;
}

/** Deriva listas y errores del borrador; no modifica entradas ni realiza solicitudes. */
export function validarFormularioSeo({ siteUrl, titulo, descripcion, google, bing, publicas, bloqueadas }: DatosSeo) {
    const listaPublicas = aLista(publicas);
    const listaBloqueadas = aLista(bloqueadas);
    const rutasMalas = [...listaPublicas, ...listaBloqueadas].filter((r) => !RUTA_VALIDA.test(r));
    const errores: string[] = [];
    if (!dominioValido(siteUrl)) errores.push('El dominio debe iniciar con http:// o https://.');
    if (!CODIGO_VALIDO.test(google.trim())) errores.push('El código de Google solo admite letras, números, guion y guion bajo (sin "google-site-verification=").');
    if (!CODIGO_VALIDO.test(bing.trim())) errores.push('El código de Bing solo admite letras, números, guion y guion bajo.');
    if (titulo.length > MAX_TITULO) errores.push(`El título supera ${MAX_TITULO} caracteres.`);
    if (descripcion.length > MAX_DESCRIPCION) errores.push(`La meta descripción supera ${MAX_DESCRIPCION} caracteres.`);
    if (listaPublicas.length > MAX_RUTAS) errores.push(`Máximo ${MAX_RUTAS} páginas en el sitemap.`);
    if (listaBloqueadas.length > MAX_RUTAS) errores.push(`Máximo ${MAX_RUTAS} rutas bloqueadas.`);
    if (rutasMalas.length) errores.push(`Rutas no válidas (deben iniciar con "/" y no tener espacios): ${rutasMalas.slice(0, 3).join(', ')}`);
    const descripcionTruncada = /[,;:]$/.test(descripcion.trim());

    return { listaPublicas, listaBloqueadas, errores, descripcionTruncada };
}
