import { useEffect, useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import inventarioService, {
  type ComprobanteEntradaAjuste,
  type ComprobanteEntradaAjusteItem,
  type TipoAjuste,
} from '@/app/services/inventarioService';

export type ComprobanteEntradaSeleccion = {
  recepcionId: string;
  numeroRecepcion: string;
  bodega: string;
  sku: string;
  costoUnitario: number;
  cantidadRecibida: number;
};

type Props = {
  recepcionCompraId: string;
  onSelect: (seleccion: ComprobanteEntradaSeleccion | null) => void;
  tipoAjusteDireccion: TipoAjuste | null;
  /** Aviso al usuario cuando falla la carga; lo aporta la presentación. */
  avisarError: (error: unknown, mensaje: string) => void;
};

/**
 * Carga los comprobantes de entrada aprobados y traduce la elección a una selección para el formulario.
 * - Service: inventarioService.listarComprobantesEntradaAjustes (GET /api/inventario/ajustes/comprobantes-entrada).
 * - Depende solo de tipoAjusteDireccion; en cada cambio llama onSelect(null).
 * - Entrega: comprobantes, loading, comprobante e ítems actuales y manejadores. Error: aviso y lista vacía.
 * - Al desmontar: ignora la respuesta pendiente.
 */
export function useComprobantesEntradaAjuste({ recepcionCompraId, onSelect, tipoAjusteDireccion, avisarError }: Props) {
  const [comprobantes, setComprobantes] = useState<ComprobanteEntradaAjuste[]>([]);
  const [loading, setLoading] = useState(true);

  // Al cambiar la dirección se ajusta el estado de carga durante el render (también al montar, donde `loading` nace en true).
  useAjustarAlCambiar([tipoAjusteDireccion], () => {
    if (!tipoAjusteDireccion) {
      setComprobantes([]);
      setLoading(false);
    } else {
      setLoading(true);
    }
  }, { incluirMontaje: true });

  useEffect(() => {
    onSelect(null);
    if (!tipoAjusteDireccion) return;
    let mounted = true;
    const load = async (): Promise<void> => {
      try {
        const data = await inventarioService.listarComprobantesEntradaAjustes();
        if (!mounted) return;
        const asociados = tipoAjusteDireccion === 'NEGATIVO'
          ? data
            .map((comprobante) => ({
              ...comprobante,
              items: comprobante.items.filter((item) => Number(item.disponibleKardex || 0) > 0),
            }))
            .filter((comprobante) => comprobante.items.length > 0)
          : data;
        setComprobantes(asociados);
      } catch (error) {
        console.error('Error cargando comprobantes de entrada:', error);
        avisarError(error, 'No se pudieron cargar los comprobantes de entrada aprobados.');
        if (mounted) setComprobantes([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- La consulta depende solo de la dirección del ajuste; onSelect/avisarError cambian en cada render y repetirían la petición.
  }, [tipoAjusteDireccion]);

  const comprobanteActual = useMemo(
    () => comprobantes.find((item) => item.recepcionId === recepcionCompraId) ?? null,
    [comprobantes, recepcionCompraId],
  );

  const itemsSku = useMemo((): ComprobanteEntradaAjusteItem[] => {
    if (!comprobanteActual) return [];
    return comprobanteActual.items;
  }, [comprobanteActual]);

  const resolverBodega = (
    comprobante: ComprobanteEntradaAjuste,
    item: ComprobanteEntradaAjusteItem | null,
  ): string => {
    if (item?.bodega) return String(item.bodega).trim();
    if (comprobante.bodega) return String(comprobante.bodega).trim();
    return String(comprobante.bodegas?.[0] || '').trim();
  };

  const emitirSeleccion = (
    comprobante: ComprobanteEntradaAjuste | null,
    item: ComprobanteEntradaAjusteItem | null,
  ): void => {
    if (!comprobante) {
      onSelect(null);
      return;
    }
    if (!item) {
      const bodegaComprobante = resolverBodega(comprobante, null);
      if (!bodegaComprobante) {
        onSelect(null);
        return;
      }
      onSelect({
        recepcionId: comprobante.recepcionId,
        numeroRecepcion: comprobante.numeroRecepcion,
        bodega: bodegaComprobante,
        sku: '',
        costoUnitario: 0,
        cantidadRecibida: 0,
      });
      return;
    }
    onSelect({
      recepcionId: comprobante.recepcionId,
      numeroRecepcion: comprobante.numeroRecepcion,
      bodega: resolverBodega(comprobante, item),
      sku: item.sku,
      costoUnitario: item.costoUnitario,
      cantidadRecibida: item.cantidadRecibida,
    });
  };

  const handleComprobanteChange = (nextRecepcionId: string): void => {
    const comprobante = comprobantes.find((item) => item.recepcionId === nextRecepcionId) ?? null;
    if (!comprobante) {
      onSelect(null);
      return;
    }
    const primerItem = comprobante.items[0] ?? null;
    emitirSeleccion(comprobante, primerItem);
  };

  const handleSkuChange = (nextSku: string): void => {
    if (!comprobanteActual) return;
    const item = comprobanteActual.items.find((row) => row.sku === nextSku) ?? null;
    emitirSeleccion(comprobanteActual, item);
  };

  return {
    comprobantes,
    loading,
    comprobanteActual,
    itemsSku,
    handleComprobanteChange,
    handleSkuChange,
  };
}
