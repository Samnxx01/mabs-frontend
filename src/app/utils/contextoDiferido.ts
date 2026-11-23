/**
 * Construye un contexto de lectura perezosa por render.
 * Cada propiedad se evalúa únicamente al consultarla: no adelanta la lectura de
 * valores declarados después ni cambia los cierres capturados por callbacks.
 */
export function crearContextoDiferido<T extends Record<string, () => unknown>>(lectores: T) {
    type Contexto = { [K in keyof T]: ReturnType<T[K]> };
    const contexto = Object.defineProperties({}, Object.fromEntries(
        Object.entries(lectores).map(([key, get]) => [key, { get, enumerable: true }]),
    )) as Contexto;
    return (): Contexto => contexto;
}
