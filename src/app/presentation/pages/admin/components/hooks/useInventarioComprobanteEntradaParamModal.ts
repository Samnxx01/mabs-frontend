import { useEffect, useMemo, useState } from 'react';
import inventarioService from '@/app/services/inventarioService';
import { type InventarioOrdenCompra } from '@/app/services/inventarioService';
import { TIPO_DOCUMENTO_ENTRADA_FISICA } from '../../inventario/inventarioComprasMensajes';
import { getOrdenCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import { nextDocNumero } from '@/app/services/inventario/documentoSoporteNumeracion';
import type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';

import { InventarioComprobanteEntradaParamValues, buildRecepcionItems, ordenCompraTienePendienteRecepcion, ordenCompraEstaConfirmada, tiposCatalogoActivos, resolverTipoDocumentoDefault, numeroRecepcionParaOrden, consecutivoOrdenCompra, InventarioComprobanteEntradaParamModalProps } from './inventarioComprobanteEntradaParamModalTipos';

/**
 * Estado, efectos y acciones de InventarioComprobanteEntradaParamModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioComprobanteEntradaParamModal(props: InventarioComprobanteEntradaParamModalProps) {
  const { open, ordenesCompra, saving = false } = props;

  const ordenesSorted = useMemo(
    () => [...ordenesCompra].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')) || String(b.numeroOrden || '').localeCompare(String(a.numeroOrden || ''))),
    [ordenesCompra]
  );


  const ordenesElegibles = useMemo(
    () => ordenesSorted.filter((oc) => ordenCompraEstaConfirmada(oc) && ordenCompraTienePendienteRecepcion(oc)),
    [ordenesSorted],
  );


  const [values, setValues] = useState<InventarioComprobanteEntradaParamValues>({
    ordenId: '',
    documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA,
    documentoNumero: '',
  });

  const [tiposDoc, setTiposDoc] = useState<DocumentoSoporteTipoConfig[]>([]);

  const [configOpen, setConfigOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);


  const orden = useMemo(
    () => ordenesSorted.find((oc) => getOrdenCompraId(oc) === values.ordenId) ?? null,
    [ordenesSorted, values.ordenId],
  );

  const ordenTienePendienteRecepcion = useMemo(
    () => Boolean(orden) && buildRecepcionItems(orden as InventarioOrdenCompra).length > 0,
    [orden]
  );


  const tieneSecuenciaEntrada = tiposDoc.some((t) => t.codigo === TIPO_DOCUMENTO_ENTRADA_FISICA);


  const tipoEntradaConfig = useMemo(
    () => tiposDoc.find((t) => t.codigo === TIPO_DOCUMENTO_ENTRADA_FISICA) ?? null,
    [tiposDoc],
  );


  const numeroSugerido = useMemo(
    () => numeroRecepcionParaOrden(orden, tipoEntradaConfig)
      || nextDocNumero(TIPO_DOCUMENTO_ENTRADA_FISICA, tiposDoc).numero,
    [orden, tipoEntradaConfig, tiposDoc],
  );

  const consecutivoSeleccionado = useMemo(() => consecutivoOrdenCompra(orden), [orden]);


  const canPreview =
    Boolean(orden)
    && ordenTienePendienteRecepcion
    && tieneSecuenciaEntrada
    && Boolean(values.documentoNumero.trim() || numeroSugerido)
    && !saving
    && !submitting;


  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setTiposDoc([]);
    inventarioService.listarDocumentosSoporte()
      .then((serverRows) => {
        if (cancelled) return;
        const activos = tiposCatalogoActivos(serverRows);
        const tipoDefault = resolverTipoDocumentoDefault(serverRows);
        setTiposDoc(activos);
        const { numero } = nextDocNumero(tipoDefault, activos);
        setValues((p) => ({
          ...p,
          documentoTipo: tipoDefault,
          documentoNumero: numero || '',
        }));
      })
      .catch((error) => {
        console.error('Error cargando documentos soporte:', error);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);


  useEffect(() => {
    if (!open) return;
    // Si el número está vacío, sugiere el consecutivo de RECEPCION_OC
    if (!values.documentoNumero.trim() && tiposDoc.length) {
      const { numero } = nextDocNumero(TIPO_DOCUMENTO_ENTRADA_FISICA, tiposDoc);
      if (numero) {
        setValues((p) => ({
          ...p,
          documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA,
          documentoNumero: numero,
        }));
      }
    }
  }, [open, values.documentoNumero, tiposDoc]);


  useEffect(() => {
    if (!open || !tiposDoc.length || !tieneSecuenciaEntrada) return;
    if (values.documentoTipo !== TIPO_DOCUMENTO_ENTRADA_FISICA) {
      const { numero } = nextDocNumero(TIPO_DOCUMENTO_ENTRADA_FISICA, tiposDoc);
      setValues((p) => ({
        ...p,
        documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA,
        documentoNumero: numero || p.documentoNumero,
      }));
    }
  }, [open, values.documentoTipo, tiposDoc, tieneSecuenciaEntrada]);


  useEffect(() => {
    if (!open || !orden || !tipoEntradaConfig) return;
    const numeroOrden = numeroRecepcionParaOrden(orden, tipoEntradaConfig);
    if (!numeroOrden) return;
    setValues((actual) => {
      if (actual.documentoTipo === TIPO_DOCUMENTO_ENTRADA_FISICA && actual.documentoNumero === numeroOrden) return actual;
      return { ...actual, documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA, documentoNumero: numeroOrden };
    });
  }, [open, orden, tipoEntradaConfig]);

  return {
    ordenesSorted,
    ordenesElegibles,
    orden,
    ordenTienePendienteRecepcion,
    tieneSecuenciaEntrada,
    tipoEntradaConfig,
    numeroSugerido,
    consecutivoSeleccionado,
    canPreview,
    values,
    setValues,
    tiposDoc,
    setTiposDoc,
    configOpen,
    setConfigOpen,
    submitting,
    setSubmitting,
  };
}
