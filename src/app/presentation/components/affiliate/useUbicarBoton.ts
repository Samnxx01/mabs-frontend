import type { PointerEvent } from 'react';

const limitar = (valor: number): number => Math.round(Math.min(100, Math.max(0, valor)));

/**
 * Permite colocar el botón del banner con clic o arrastrando sobre la imagen (solo en la vista previa del admin).
 * Entrega la posición en porcentaje, de modo que el botón nunca se sale de la imagen.
 */
export function useUbicarBoton(onUbicar?: (x: number, y: number) => void) {
    if (!onUbicar) return undefined;

    const ubicar = (e: PointerEvent<HTMLDivElement>): void => {
        const area = e.currentTarget.getBoundingClientRect();
        const boton = e.currentTarget.querySelector('button')?.getBoundingClientRect();
        // El puntero queda en el centro del botón: 0 % lo pega a un borde y 100 % al opuesto.
        const porcentaje = (puntero: number, largo: number, propio: number) =>
            limitar(((puntero - propio / 2) / Math.max(1, largo - propio)) * 100);
        onUbicar(
            porcentaje(e.clientX - area.left, area.width, boton?.width ?? 0),
            porcentaje(e.clientY - area.top, area.height, boton?.height ?? 0),
        );
    };

    return {
        onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            ubicar(e);
        },
        onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) ubicar(e);
        },
    };
}
