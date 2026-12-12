import { useState } from 'react';
import inventarioService, { type InventarioLibroFiscalConfig } from '@/app/services/inventarioService';
import { useCatalogoDeLibroFiscal, type FuenteCatalogoLibroFiscal } from './useCatalogoDeLibroFiscal';

/**
 * Catálogo de formatos del libro fiscal. La fuente se declara dentro del hook para que el manifiesto
 * de endpoints siga sus llamadas, y se fija con useState para que la carga no se repita.
 */
export function useFormatosLibroFiscal(open: boolean, libro: InventarioLibroFiscalConfig | null) {
  const [fuente] = useState<FuenteCatalogoLibroFiscal>(() => ({
    listar: (libroId) => inventarioService.listarFormatosLibroFiscal(libroId),
    guardar: (libroId, rows) => inventarioService.guardarFormatosLibroFiscal(libroId, rows),
    errorCarga: 'No se pudieron cargar los formatos.',
    exitoGuardado: 'Formatos guardados.',
    errorGuardado: 'No se pudieron guardar los formatos.',
  }));
  return useCatalogoDeLibroFiscal(open, libro, fuente);
}
