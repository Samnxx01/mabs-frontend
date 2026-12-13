import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService from '@/app/services/inventarioService';
import { type InventarioOrdenCompra } from '@/app/services/inventarioService';
import { mensajeErrorComprasInventario, TIPO_DOCUMENTO_ENTRADA_FISICA } from '../../inventario/inventarioComprasMensajes';
import { getOrdenCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import { nextDocNumero } from '@/app/services/inventario/documentoSoporteNumeracion';
import type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';

import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { InventarioComprobanteEntradaParamValues, buildRecepcionItems, ordenCompraTienePendienteRecepcion, ordenCompraEstaConfirmada, tiposCatalogoActivos, resolverTipoDocumentoDefault, numeroRecepcionParaOrden, consecutivoOrdenCompra, InventarioComprobanteEntradaParamModalProps } from './inventarioComprobanteEntradaParamModalTipos';

/**
 * Estado, efectos y acciones de InventarioComprobanteEntradaParamModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioComprobanteEntradaParamModal(props: InventarioComprobanteEntradaParamModalProps) {
  const { open, ordenesCompra, saving = false, onOpenChange, onPreview } = props;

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


  // Al abrir: vacía el catálogo de tipos y lo digitado durante el render (sin cascada desde el efecto). El padre
  // también cierra el diálogo sin pasar por `cambiarApertura` (al abrir la vista previa).
  useAjustarAlCambiar([open], () => {
    if (!open) return;
    setTiposDoc([]);
    setValues({ ordenId: '', documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA, documentoNumero: '' });
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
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


  useAjustarAlCambiar([open, values.documentoNumero, tiposDoc], () => {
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
  }, { incluirMontaje: true });


  useAjustarAlCambiar([open, values.documentoTipo, tiposDoc, tieneSecuenciaEntrada], () => {
    if (!open || !tiposDoc.length || !tieneSecuenciaEntrada) return;
    if (values.documentoTipo !== TIPO_DOCUMENTO_ENTRADA_FISICA) {
      const { numero } = nextDocNumero(TIPO_DOCUMENTO_ENTRADA_FISICA, tiposDoc);
      setValues((p) => ({
        ...p,
        documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA,
        documentoNumero: numero || p.documentoNumero,
      }));
    }
  }, { incluirMontaje: true });


  useAjustarAlCambiar([open, orden, tipoEntradaConfig], () => {
    if (!open || !orden || !tipoEntradaConfig) return;
    const numeroOrden = numeroRecepcionParaOrden(orden, tipoEntradaConfig);
    if (!numeroOrden) return;
    setValues((actual) => {
      if (actual.documentoTipo === TIPO_DOCUMENTO_ENTRADA_FISICA && actual.documentoNumero === numeroOrden) return actual;
      return { ...actual, documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA, documentoNumero: numeroOrden };
    });
  }, { incluirMontaje: true });

  const elegirTipoDocumento = (codigo: string): void => {
    if (codigo !== TIPO_DOCUMENTO_ENTRADA_FISICA) return;
    const { numero } = nextDocNumero(TIPO_DOCUMENTO_ENTRADA_FISICA, tiposDoc);
    setValues((p) => ({
      ...p,
      documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA,
      documentoNumero: numero || '',
    }));
  };

  /** Sugiere el consecutivo según la orden o, en su defecto, la secuencia global. */
  const generarNumero = (): void => {
    const numero = numeroRecepcionParaOrden(orden, tipoEntradaConfig)
      || nextDocNumero(TIPO_DOCUMENTO_ENTRADA_FISICA, tiposDoc).numero;
    if (numero) {
      setValues((p) => ({
        ...p,
        documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA,
        documentoNumero: numero,
      }));
    }
  };

  const elegirOrden = (ordenId: string): void => {
    const ordenSeleccionada = ordenesSorted.find((oc) => getOrdenCompraId(oc) === ordenId) ?? null;
    const numeroOrden = numeroRecepcionParaOrden(ordenSeleccionada, tipoEntradaConfig);
    setValues((p) => ({
      ...p,
      ordenId,
      documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA,
      documentoNumero: numeroOrden || p.documentoNumero,
    }));
  };

  /** Registra el borrador de recepción con los pendientes actuales de la orden y abre su vista previa. */
  const generarComprobante = async (): Promise<void> => {
    if (!orden) return;
    const tipo = TIPO_DOCUMENTO_ENTRADA_FISICA;
    if (!tieneSecuenciaEntrada) {
      toast.error(`Configure la secuencia ${TIPO_DOCUMENTO_ENTRADA_FISICA} en Parametrizar.`);
      return;
    }
    const numeroDigitado = values.documentoNumero.trim();
    const expected = numeroRecepcionParaOrden(orden, tipoEntradaConfig)
      || nextDocNumero(tipo, tiposDoc).numero;
    const numeroFinal = expected || numeroDigitado;
    if (!numeroFinal) return;

    try {
      setSubmitting(true);
      const ordenFresh = await inventarioService.obtenerOrdenCompra(getOrdenCompraId(orden));
      const items = buildRecepcionItems(ordenFresh);
      if (!items.length) {
        toast.error(
          mensajeErrorComprasInventario(
            ordenFresh.estado === 'RECIBIDA_TOTAL'
              ? new Error(
                  'Esta orden ya fue recibida por completo (recepcion automatica o comprobante previo).',
                )
              : new Error('No hay cantidades pendientes por recibir en esta orden.'),
          ),
          { autoClose: 10000 },
        );
        return;
      }
      const data = await inventarioService.registrarRecepcionOrdenCompra(getOrdenCompraId(ordenFresh), {
        confirmar: false,
        numeroRecepcion: numeroFinal,
        documentoSoporte: { tipo, numero: numeroFinal },
        items,
      });
      const numeroAsignado = String(data?.recepcion?.numeroRecepcion || numeroFinal).trim();
      setValues((actual) => ({ ...actual, documentoNumero: numeroAsignado }));
      // El borrador ya existe: si falla la relectura de secuencias no se anuncia que el registro falló.
      try {
        setTiposDoc(tiposCatalogoActivos(await inventarioService.listarDocumentosSoporte()));
      } catch (error) {
        console.error('Error refrescando secuencias:', error);
      }
      toast.info(
        `Borrador ${numeroAsignado} creado. Confirme el comprobante para ocupar la secuencia.`,
        { autoClose: 10000 },
      );
      onPreview({
        data,
        documentoSoporte: { tipo, numero: numeroAsignado },
      });
    } catch (error) {
      console.error('Error registrando comprobante de entrada:', error);
      toast.error(
        mensajeErrorComprasInventario(error, 'No se pudo registrar el comprobante de entrada.'),
        { autoClose: 10000 },
      );
    } finally {
      setSubmitting(false);
    }
  };

  /** Tras guardar las secuencias se refresca el catálogo y el número sugerido. */
  const alGuardarSecuencias = async (next?: DocumentoSoporteTipoConfig[]): Promise<void> => {
    const serverRows = next?.length ? next : await inventarioService.listarDocumentosSoporte();
    const activos = tiposCatalogoActivos(serverRows);
    setTiposDoc(activos);
    const tipoActual = TIPO_DOCUMENTO_ENTRADA_FISICA;
    const configEntrada = activos.find((row) => row.codigo === tipoActual) ?? null;
    const numero = numeroRecepcionParaOrden(orden, configEntrada)
      || nextDocNumero(tipoActual, activos).numero;
    setValues((p) => ({
      ...p,
      documentoTipo: tipoActual,
      documentoNumero: numero || '',
    }));
  };

  /** Al cerrar se descarta lo digitado. */
  const cambiarApertura = (next: boolean): void => {
    onOpenChange(next);
    if (!next) {
      setValues({ ordenId: '', documentoTipo: TIPO_DOCUMENTO_ENTRADA_FISICA, documentoNumero: '' });
    }
  };

  return {
    elegirTipoDocumento,
    generarNumero,
    elegirOrden,
    generarComprobante,
    alGuardarSecuencias,
    cambiarApertura,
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
    configOpen,
    setConfigOpen,
    submitting,
  };
}
