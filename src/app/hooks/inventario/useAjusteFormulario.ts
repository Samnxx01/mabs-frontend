import React, { useEffect, useMemo, useState } from 'react';
import inventarioService, {
  type AjustePayload,
  type BodegaInventario,
  type InventarioTipoAjuste,
  type TipoAjuste,
} from '@/app/services/inventarioService';

/** Selección que entrega el selector de comprobante de entrada y que se copia al formulario. */
type SeleccionComprobante = {
  recepcionId: string;
  sku: string;
  bodega: string;
  costoUnitario: number;
};

const CODIGO_CONTEO_ENTRADA = 'ERROR_CONTEO_ENTRADA';
const CAUSAL_TRASLADO = 'TRASLADO';

const esTipoAjusteNegativo = (codigo?: string, direccion?: TipoAjuste | null): boolean => {
  if (direccion === 'NEGATIVO') return true;
  const norm = String(codigo || '').trim().toUpperCase();
  return ['AJUSTE_NEGATIVO', 'MERMA', 'DANO', 'ERROR_CONTEO_SALIDA'].includes(norm)
    || norm.includes('NEGATIVO')
    || norm.includes('SALIDA');
};

type Props = {
  ajusteForm: AjustePayload;
  setAjusteForm: React.Dispatch<React.SetStateAction<AjustePayload>>;
  bodegas: BodegaInventario[];
  tiposAjusteRefreshKey: number;
};

/**
 * Reglas del formulario de solicitud de ajuste.
 * - Service: inventarioService.listarTiposAjusteAdmin (GET /api/inventario/ajustes/tipos/admin).
 * - Cuándo: al montar y cuando cambian el tipo elegido o la clave de refresco del catálogo.
 * - Entrega: dirección del tipo, indicadores de conteo y traslado, bodegas activas/destino y manejadores.
 * - Estados de carga y error: NO EXISTE (un fallo solo se registra en consola).
 * - Al desmontar: ignora la respuesta pendiente.
 */
export function useAjusteFormulario({ ajusteForm, setAjusteForm, bodegas, tiposAjusteRefreshKey }: Props) {
  const [tipoAjusteDireccion, setTipoAjusteDireccion] = useState<TipoAjuste | null>(null);

  useEffect(() => {
    let cancelled = false;
    void inventarioService.listarTiposAjusteAdmin().then((tipos) => {
      if (cancelled) return;
      const tipo = tipos.find((item) => item.codigo === ajusteForm.tipoAjusteCodigo);
      if (tipo?.direccion) {
        setTipoAjusteDireccion(tipo.direccion);
        return;
      }
      setTipoAjusteDireccion(null);
      if (ajusteForm.tipoAjusteCodigo) {
        setAjusteForm((prev) => prev.tipoAjusteCodigo === ajusteForm.tipoAjusteCodigo
          ? { ...prev, tipoAjusteCodigo: '' }
          : prev);
      }
    }).catch((error) => {
      console.error('Error resolviendo el tipo de ajuste seleccionado:', error);
    });
    return () => {
      cancelled = true;
    };
  }, [ajusteForm.tipoAjusteCodigo, tiposAjusteRefreshKey, setAjusteForm]);

  const esNegativo = esTipoAjusteNegativo(ajusteForm.tipoAjusteCodigo, tipoAjusteDireccion);
  const esConteoEntrada = String(ajusteForm.tipoAjusteCodigo || '').trim().toUpperCase() === CODIGO_CONTEO_ENTRADA;
  const esTraslado = esNegativo
    || String(ajusteForm.causal || '').trim().toUpperCase() === CAUSAL_TRASLADO;

  useEffect(() => {
    if (!esNegativo) return;
    setAjusteForm((prev) => {
      if (String(prev.causal || '').trim().toUpperCase() === CAUSAL_TRASLADO) return prev;
      return { ...prev, causal: CAUSAL_TRASLADO };
    });
  }, [esNegativo, setAjusteForm]);

  const bodegasActivas = useMemo(
    () => bodegas.filter((bodega) => bodega.estado !== false),
    [bodegas],
  );

  const bodegasDestino = useMemo(
    () => bodegasActivas.filter((bodega) => String(bodega.nombre || '').trim() !== String(ajusteForm.bodega || '').trim()),
    [bodegasActivas, ajusteForm.bodega],
  );

  const handleComprobanteSelect = (seleccion: SeleccionComprobante | null): void => {
    if (!seleccion) {
      setAjusteForm((prev) => ({
        ...prev,
        recepcionCompraId: '',
        sku: '',
        bodega: '',
        bodegaDestino: '',
        costoUnitarioReferencia: 0,
      }));
      return;
    }
    setAjusteForm((prev) => ({
      ...prev,
      recepcionCompraId: seleccion.recepcionId,
      sku: seleccion.sku,
      bodega: seleccion.bodega,
      bodegaDestino: prev.bodegaDestino === seleccion.bodega ? '' : prev.bodegaDestino,
      costoUnitarioReferencia: seleccion.costoUnitario,
    }));
  };

  /** El selector entrega el tipo completo; de él solo interesa la dirección del ajuste. */
  const handleTipoChange = (codigo: string, tipo?: InventarioTipoAjuste): void => {
    const dir = tipo?.direccion || null;
    setTipoAjusteDireccion(dir);
    const negativo = esTipoAjusteNegativo(codigo, dir);
    setAjusteForm((prev) => ({
      ...prev,
      tipoAjusteCodigo: codigo,
      recepcionCompraId: '',
      sku: '',
      bodega: '',
      costoUnitarioReferencia: 0,
      causal: negativo ? CAUSAL_TRASLADO : prev.causal,
      bodegaDestino: negativo ? prev.bodegaDestino : '',
    }));
  };

  const handleCausalChange = (codigo: string): void => {
    const traslado = String(codigo || '').trim().toUpperCase() === CAUSAL_TRASLADO;
    setAjusteForm((prev) => ({
      ...prev,
      causal: codigo,
      bodegaDestino: traslado ? prev.bodegaDestino : '',
    }));
  };

  return {
    tipoAjusteDireccion,
    esConteoEntrada,
    esTraslado,
    bodegasActivas,
    bodegasDestino,
    handleComprobanteSelect,
    handleTipoChange,
    handleCausalChange,
  };
}
