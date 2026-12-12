import { toast } from 'sonner';

/** Vincula las APIs de una pestaña de configuración y avisa el resultado. */
export function useVincularApisConAviso(vincular: (path: string, componente: string) => Promise<void>) {
  return async (path: string, componente: string): Promise<void> => {
    try {
      await vincular(path, componente);
      toast.success(`APIs de ${componente} vinculadas.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudieron vincular las APIs.');
    }
  };
}
