import { useCallback, useState } from 'react';
import inventarioService, { type InventarioCausalAjuste } from '@/app/services/inventarioService';

/**
 * Datos del selector de causal de ajuste.
 *
 * - Service: `inventarioService.listarCausalesAjuste` (GET /api/inventario/ajustes/causales, solo activas).
 * - Cuándo: cada vez que el selector invoca `loadOptions` (al montar y al cambiar `internalRefresh` o la clave externa).
 * - Entrega: `loadOptions`, `buscarCausal` (sobre lo último cargado), estado del submodal de registro y `handleCreada`.
 * - Sin caché entre montajes; nada que limpiar al desmontar.
 */
export function useCausalAjusteSelect() {
  const [submodalOpen, setSubmodalOpen] = useState(false);
  const [internalRefresh, setInternalRefresh] = useState(0);
  const [causalesCache, setCausalesCache] = useState<InventarioCausalAjuste[]>([]);

  const loadOptions = useCallback(async () => {
    const data = await inventarioService.listarCausalesAjuste();
    setCausalesCache(data);
    return data.map((causal) => ({
      codigo: causal.codigo,
      nombre: causal.nombre,
    }));
  }, []);

  const handleCreada = (): void => {
    setInternalRefresh((prev) => prev + 1);
  };

  const buscarCausal = (codigo: string): InventarioCausalAjuste | undefined => causalesCache.find((item) => item.codigo === codigo);

  return { submodalOpen, setSubmodalOpen, internalRefresh, loadOptions, handleCreada, buscarCausal };
}
