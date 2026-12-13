import React from 'react';
import inventarioService, { type BodegaInventario, type CrearComprobanteContablePayload, type FiltroPeriodoContable, type InventarioComprobanteContable } from '@/app/services/inventarioService';
import productosService, { type BackendProducto } from '@/app/services/productosService';
import type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';

import { emptyForm } from '@/app/services/contabilidad/comprobantePresentacion';
import { useAjustarAlCambiar } from '@/app/hooks/shared/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de ConfigComprobante. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useConfigComprobante(periodo: FiltroPeriodoContable | null = {}) {
  /** null = el periodo aún no está resuelto. */
  const listo = periodo !== null;
  const anio = periodo?.anio;
  const mes = periodo?.mes;
  const [rows, setRows] = React.useState<InventarioComprobanteContable[]>([]);

  const [loading, setLoading] = React.useState(false);

  const [saving, setSaving] = React.useState(false);

  const [error, setError] = React.useState('');

  const [modalOpen, setModalOpen] = React.useState(false);

  const [configOpen, setConfigOpen] = React.useState(false);

  const [tiposDoc, setTiposDoc] = React.useState<DocumentoSoporteTipoConfig[]>([]);

  const [siguientePreview, setSiguientePreview] = React.useState('');

  const [form, setForm] = React.useState<CrearComprobanteContablePayload>(() => emptyForm());

  const [productos, setProductos] = React.useState<BackendProducto[]>([]);

  const [productosLoading, setProductosLoading] = React.useState(false);

  const [bodegas, setBodegas] = React.useState<BodegaInventario[]>([]);


  const productosConSku = React.useMemo(
    () => productos.filter((p) => String(p.sku || '').trim()),
    [productos],
  );


  /** Número de la última lectura pedida: la de un periodo anterior que llegue tarde se descarta. */
  const turno = React.useRef(0);

  /** Lee los comprobantes del periodo; quien la invoque decide si marca `loading` antes. */
  const leerComprobantes = React.useCallback((): Promise<void> => {
    if (!listo) return Promise.resolve();
    const miTurno = ++turno.current;
    return inventarioService.listarComprobantesContables({ anio, mes })
      .then((result) => { if (miTurno === turno.current) setRows(result.data); })
      .catch((err) => {
        if (miTurno !== turno.current) return;
        setError(err instanceof Error ? err.message : 'No se pudieron cargar los comprobantes contables.');
        setRows([]);
      })
      .finally(() => { if (miTurno === turno.current) setLoading(false); });
  }, [listo, anio, mes]);

  /** Recarga marcando `loading` (acciones y tiempo real). */
  const cargarComprobantes = React.useCallback((): Promise<void> => {
    if (!listo) return Promise.resolve();
    setLoading(true);
    setError('');
    return leerComprobantes();
  }, [listo, leerComprobantes]);


  const cargarTiposDocumento = React.useCallback(async () => {
    const data = await inventarioService.listarDocumentosSoporte();
    const activos = data.filter((t) => t.activo);
    setTiposDoc(data);
    return activos;
  }, []);


  const cargarProductos = React.useCallback(async () => {
    setProductosLoading(true);
    try {
      const data = await productosService.listarProductosAdmin({ estadoCatalogo: 'ACTIVO' });
      setProductos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los productos del catálogo.');
      setProductos([]);
    } finally {
      setProductosLoading(false);
    }
  }, []);


  const cargarBodegas = React.useCallback(async () => {
    try {
      setBodegas((await inventarioService.listarBodegas()).filter((b) => b.estado !== false));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las bodegas.');
      setBodegas([]);
    }
  }, []);


  const refrescarSiguienteNumero = React.useCallback(async (codigo: string) => {
    if (!codigo) {
      setSiguientePreview('');
      return;
    }
    try {
      const preview = await inventarioService.previewSiguienteNumeroComprobante(codigo);
      setSiguientePreview(preview.siguienteFormateado);
      setForm((prev) => ({
        ...prev,
        documentoCodigo: codigo,
        referenceDocument: {
          ...prev.referenceDocument,
          type: codigo,
          number: preview.siguienteFormateado,
        },
      }));
    } catch (err) {
      setSiguientePreview('');
      setError(err instanceof Error ? err.message : 'No se pudo obtener el siguiente numero.');
    }
  }, []);


  // Marca la carga durante el render cuando cambia el periodo (sin cascada desde el efecto).
  useAjustarAlCambiar([leerComprobantes], () => { if (listo) { setLoading(true); setError(''); } }, { incluirMontaje: true });
  React.useEffect(() => {
    void leerComprobantes();
  }, [leerComprobantes]);


  // El formulario se vacía al abrir, no al terminar la carga: eso borraba lo que ya se hubiera digitado.
  useAjustarAlCambiar([modalOpen], () => {
    if (modalOpen) { setForm(emptyForm()); setSiguientePreview(''); }
  });
  React.useEffect(() => {
    if (!modalOpen) return;
    let cancelled = false;
    void (async () => {
      try {
        const [activos] = await Promise.all([cargarTiposDocumento(), cargarProductos(), cargarBodegas()]);
        if (cancelled) return;
        const codigo = activos[0]?.codigo || 'COMPROBANTE_CONTABLE';
        setForm((prev) => ({ ...prev, documentoCodigo: codigo, referenceDocument: { ...prev.referenceDocument, type: codigo } }));
        await refrescarSiguienteNumero(codigo);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'No se pudieron cargar los tipos de documento.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [modalOpen, cargarTiposDocumento, cargarProductos, cargarBodegas, refrescarSiguienteNumero]);


  const guardarComprobante = async (): Promise<void> => {
    setSaving(true);
    setError('');
    try {
      await inventarioService.crearComprobanteContable({
        ...form,
        sku: form.sku.trim().toUpperCase(),
        quantity: Number(form.quantity || 0),
        unitCost: form.direction === 'IN' ? Number(form.unitCost || 0) : Number(form.unitCost || 0),
        reason: form.reason.trim(),
        documentoCodigo: form.documentoCodigo || form.referenceDocument.type,
        usarSecuenciaAutomatica: true,
        referenceDocument: {
          type: form.referenceDocument.type?.trim().toUpperCase(),
          issuedAt: form.referenceDocument.issuedAt || null,
        },
      });
      setModalOpen(false);
      setForm(emptyForm());
      await cargarComprobantes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el comprobante contable.');
    } finally {
      setSaving(false);
    }
  };

  /** Tras cambiar las secuencias, recarga los tipos y vuelve a calcular el siguiente número. */
  const alGuardarSecuencias = async (): Promise<void> => {
    const activos = await cargarTiposDocumento();
    const codigo = form.documentoCodigo || activos[0]?.codigo;
    if (codigo) await refrescarSiguienteNumero(codigo);
  };

  return {
    alGuardarSecuencias,
    productosConSku,
    cargarComprobantes,
    cargarTiposDocumento,
    refrescarSiguienteNumero,
    guardarComprobante,
    rows,
    loading,
    saving,
    error,
    modalOpen,
    setModalOpen,
    configOpen,
    setConfigOpen,
    tiposDoc,
    siguientePreview,
    form,
    setForm,
    productos,
    productosLoading,
    bodegas,
  };
}
