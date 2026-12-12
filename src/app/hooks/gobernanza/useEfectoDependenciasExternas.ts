/** @module Efecto con lista de dependencias recibida del llamador (gobernanza). */
import { useEffect, type DependencyList, type EffectCallback } from 'react';

/**
 * Envoltorio de `useEffect` para los efectos de gobernanza que reciben su lista
 * de dependencias desde el hook llamador (patrón `getContext` + `dependencies`).
 *
 * El efecto lee su contexto a través de `getContext()` dentro del callback, por lo que
 * el análisis estático de `react-hooks/exhaustive-deps` no puede verificar una lista que
 * llega como argumento. La lista correcta la define y mantiene cada llamador; este
 * envoltorio solo la reenvía tal cual a `useEffect`, sin alterar cuándo se dispara.
 *
 * @param efecto Callback del efecto (puede devolver una función de limpieza).
 * @param dependencies Lista de dependencias definida por el hook llamador.
 */
export function useEfectoDependenciasExternas(efecto: EffectCallback, dependencies: DependencyList | undefined): void {
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la lista de dependencias la define el llamador y se reenvía sin cambios
    useEffect(efecto, dependencies);
}
