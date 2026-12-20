import { useState } from 'react';
import type { ComisionRed, ResumenComisionesRed } from '@/app/services/referidos/redComisionesTipos';
import { usePaginaRed } from './usePaginaRed';

export const TODOS_LOS_BENEFICIARIOS = 'todos';

/**
 * Beneficiario elegido en el árbol de referidos y sus comisiones paginadas. Si tras un refresco ya no
 * existe, la selección vuelve a «Todos».
 */
export function useFiltroUsuarioRed(
  beneficiarios: NonNullable<ResumenComisionesRed['beneficiarios']>,
  comisiones: ComisionRed[],
) {
  const [seleccion, setSeleccion] = useState(TODOS_LOS_BENEFICIARIOS);
  const usuario = beneficiarios.find((item) => item.usuarioId === seleccion) ?? null;
  const pagina = usePaginaRed(comisiones.filter((fila) => fila.beneficiarioId === usuario?.usuarioId));

  return {
    usuario,
    valor: usuario ? seleccion : TODOS_LOS_BENEFICIARIOS,
    pagina,
    elegir: (valor: string) => {
      setSeleccion(valor);
      pagina.cambiarPagina(1);
    },
  };
}
