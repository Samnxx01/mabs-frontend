import { useCallback, useState } from 'react';
import inventarioService, { type InventarioTipoAjuste } from '@/app/services/inventarioService';

/**
 * Datos del selector de tipo de ajuste.
 *
 * - Service: `inventarioService.listarTiposAjusteAdmin` (GET /api/inventario/ajustes/tipos/admin).
 * - Cuándo: cada vez que el selector invoca `loadOptions` (al montar y al cambiar `internalRefresh` o la clave externa).
 * - Entrega: `loadOptions`, `buscarTipo` (sobre lo último cargado), estado del submodal de registro y `handleCreado`.
 * - Sin caché entre montajes; nada que limpiar al desmontar.
 */
export function useTipoAjusteSelect() {
  const [submodalOpen, setSubmodalOpen] = useState(false);
  const [internalRefresh, setInternalRefresh] = useState(0);
  const [tiposCache, setTiposCache] = useState<InventarioTipoAjuste[]>([]);

  const loadOptions = useCallback(async () => {
    const data = await inventarioService.listarTiposAjusteAdmin();
    setTiposCache(data);
    return data.map((tipo) => ({
      codigo: tipo.codigo,
      nombre: tipo.nombre,
      extra: `${tipo.direccion === 'POSITIVO' ? 'Entrada' : 'Salida'} · ${tipo.estado === false ? 'Inactivo' : 'Activo'}`,
    }));
  }, []);

  const handleCreado = (): void => {
    setInternalRefresh((prev) => prev + 1);
  };

  const buscarTipo = (codigo: string): InventarioTipoAjuste | undefined => tiposCache.find((item) => item.codigo === codigo);

  return { submodalOpen, setSubmodalOpen, internalRefresh, loadOptions, handleCreado, buscarTipo };
}
