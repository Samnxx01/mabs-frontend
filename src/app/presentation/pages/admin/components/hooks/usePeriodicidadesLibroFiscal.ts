import { useState } from 'react';
import inventarioService, { type InventarioLibroFiscalConfig } from '@/app/services/inventarioService';
import { useCatalogoDeLibroFiscal, type FuenteCatalogoLibroFiscal } from './useCatalogoDeLibroFiscal';

/**
 * Catálogo de periodicidades del libro fiscal. La fuente se declara dentro del hook para que el manifiesto
 * de endpoints siga sus llamadas, y se fija con useState para que la carga no se repita.
 */
export function usePeriodicidadesLibroFiscal(open: boolean, libro: InventarioLibroFiscalConfig | null) {
  const [fuente] = useState<FuenteCatalogoLibroFiscal>(() => ({
    listar: (libroId) => inventarioService.listarPeriodicidadesLibroFiscal(libroId),
    guardar: (libroId, rows) => inventarioService.guardarPeriodicidadesLibroFiscal(libroId, rows),
    errorCarga: 'No se pudieron cargar las periodicidades.',
    exitoGuardado: 'Periodicidades guardadas.',
    errorGuardado: 'No se pudieron guardar las periodicidades.',
  }));
  return useCatalogoDeLibroFiscal(open, libro, fuente);
}
