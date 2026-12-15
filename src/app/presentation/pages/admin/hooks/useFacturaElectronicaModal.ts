// Historial DIAN de una factura electrónica para el modal «Ver factura electrónica» (se pide solo al abrirlo).
import { useEffect, useState } from 'react';
import { listarTrazabilidadPorFactura, type DianTrazabilidadEvento } from '@/app/services/dianService';

interface Resultado { facturaId: string; eventos: DianTrazabilidadEvento[]; error: string | null }

/** Eventos de trazabilidad de la factura; sin id (modal cerrado) no pide nada. «Cargando» = aún no hay resultado de ese id. */
export function useFacturaElectronicaModal(facturaId: string | null) {
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => {
    if (!facturaId) return undefined;
    let activo = true;
    listarTrazabilidadPorFactura(facturaId)
      .then((res) => { if (activo) setResultado({ facturaId, eventos: Array.isArray(res?.data) ? res.data : [], error: null }); })
      .catch((e: unknown) => {
        if (activo) setResultado({ facturaId, eventos: [], error: (e as Error)?.message || 'No se pudo cargar el historial DIAN de la factura.' });
      });
    return () => { activo = false; };
  }, [facturaId]);

  const vigente = resultado && resultado.facturaId === facturaId ? resultado : null;
  return { eventos: vigente?.eventos ?? [], cargando: Boolean(facturaId) && !vigente, error: vigente?.error ?? null };
}
