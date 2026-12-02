/**
 * @module Marca qué diálogos pesados ya se abrieron alguna vez. La vista monta (y descarga) cada uno la primera vez
 * que se abre y lo conserva montado después, así su estado y su animación de cierre se mantienen como antes.
 * No usa services ni peticiones; no limpia nada al desmontar.
 */
import { useRef } from 'react';

export function useDialogosBajoDemanda<K extends string>(abiertos: Record<K, boolean>): Record<K, boolean> {
    const montados = useRef({} as Record<K, boolean>);
    for (const clave of Object.keys(abiertos) as K[]) {
        if (abiertos[clave]) montados.current[clave] = true;
    }
    return montados.current;
}
