import { toast } from 'sonner';

/** Ejecuta una acción y avisa el resultado, para que los componentes no manejen errores. */
export const ejecutarConAviso = async (accion: () => Promise<unknown>, exito: string): Promise<void> => {
  try {
    await accion();
    toast.success(exito);
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'No se pudo completar la operación.');
  }
};
