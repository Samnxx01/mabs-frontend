import { useState } from 'react';
import { type PipelineBDistribucionUsuario } from '@/app/services/pipelineBComisionService';

export const TODOS_LOS_USUARIOS = 'todos';

/**
 * Usuario elegido en el filtro de la trazabilidad. Si tras un refresco ya no existe en la lista,
 * la selección vuelve a «Todos».
 */
export function useDistribucionUsuarioPipelineB(usuarios: PipelineBDistribucionUsuario[]) {
  const [seleccion, setSeleccion] = useState(TODOS_LOS_USUARIOS);
  const usuario = usuarios.find((item) => item.userId === seleccion) ?? null;

  return {
    usuario,
    valor: usuario ? seleccion : TODOS_LOS_USUARIOS,
    setSeleccion,
  };
}
