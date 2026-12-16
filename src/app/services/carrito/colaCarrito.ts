export type EjecutarOperacionCarrito = <T>(operacion: () => Promise<T>) => Promise<T>;

/** Ordena operaciones del mismo carrito y permite continuar despues de un fallo. */
export function crearColaCarrito(antesDeOperar: () => Promise<unknown>): EjecutarOperacionCarrito {
  let anterior: Promise<unknown> = Promise.resolve();
  return <T>(operacion: () => Promise<T>): Promise<T> => {
    const actual = anterior.then(async () => {
      await antesDeOperar();
      return operacion();
    });
    anterior = actual.then(() => undefined, () => undefined);
    return actual;
  };
}
