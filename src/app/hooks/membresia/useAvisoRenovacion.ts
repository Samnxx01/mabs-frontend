/**
 * @module
 * Apertura y aplazamiento del aviso de renovación (lógica movida tal cual desde MembresiaRenovacionModal).
 *
 * Capas y carga:
 * - Services: NO EXISTE; solo lee y escribe sessionStorage. Peticiones: NO EXISTE.
 * - Depende de `inactiva`. Entrega: abierto, setAbierto y aplazar. Limpieza: NO EXISTE.
 */
import { useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

const CLAVE_APLAZADO = 'mabs.renovacionMembresiaAplazada';

export function useAvisoRenovacion(inactiva: boolean) {
  const [abierto, setAbierto] = useState(false);

  // "Más tarde" se recuerda en la sesión del navegador: cambiar de layout o de pantalla no vuelve a abrir el aviso.
  // El estado de apertura se ajusta durante el render al cambiar `inactiva`; la limpieza del almacenamiento es un efecto.
  useAjustarAlCambiar(
    [inactiva],
    () => setAbierto(inactiva && sessionStorage.getItem(CLAVE_APLAZADO) !== '1'),
    { incluirMontaje: true },
  );
  useEffect(() => {
    if (!inactiva) sessionStorage.removeItem(CLAVE_APLAZADO);
  }, [inactiva]);

  const aplazar = (): void => {
    sessionStorage.setItem(CLAVE_APLAZADO, '1');
    setAbierto(false);
  };

  return { abierto, setAbierto, aplazar };
}
