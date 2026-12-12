/**
 * @module Marca qué diálogos pesados ya se abrieron alguna vez. La vista monta (y descarga) cada uno la primera vez
 * que se abre y lo conserva montado después, así su estado y su animación de cierre se mantienen como antes.
 * No usa services ni peticiones; no limpia nada al desmontar.
 */
import { useState } from 'react';

export function useDialogosBajoDemanda<K extends string>(abiertos: Record<K, boolean>): Record<K, boolean> {
    const [montados, setMontados] = useState({} as Record<K, boolean>);
    const nuevos = (Object.keys(abiertos) as K[]).filter((clave) => abiertos[clave] && !montados[clave]);
    if (nuevos.length === 0) return montados;
    // Se marcan durante el render (ajuste de estado) para que el diálogo se monte en la misma pasada en que se abre.
    const siguiente = { ...montados };
    for (const clave of nuevos) siguiente[clave] = true;
    setMontados(siguiente);
    return siguiente;
}
