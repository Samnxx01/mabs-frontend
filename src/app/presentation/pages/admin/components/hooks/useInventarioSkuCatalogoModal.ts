import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import productosService, { type BackendProducto, type BackendTipoProducto } from '@/app/services/productosService';
import { toast } from 'react-toastify';
import { generarCodigoBarrasDesdeSkú, getProductoId, inferirFormatoCodigoBarras, normalizarCodigoBarrasAlfanumerico } from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';
import { TIPO_TODOS, InventarioSkuCatalogoModalProps } from './inventarioSkuCatalogoModalTipos';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de InventarioSkuCatalogoModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioSkuCatalogoModal(props: InventarioSkuCatalogoModalProps) {
  const { open, productos: productosActivos, productosInactivos, codigosRegistrados, puedeGestionarSku = false, initialFiltro, onSelectSku, onEliminarSku, onEliminarSkusMasivo, onRefresh, onExportarExcel, onImportarExcel, onGenerarCodigosMasivo, onEliminarCodigoBarras } = props;

  const [filtro, setFiltro] = useState('');

  const [tipoFiltro, setTipoFiltro] = useState(TIPO_TODOS);

  const [estadoFiltro, setEstadoFiltro] = useState<'ACTIVOS' | 'INACTIVOS' | 'TODOS'>('ACTIVOS');

  const inactivos = useMemo(() => productosInactivos ?? [], [productosInactivos]);

  const idsInactivos = useMemo(() => new Set(inactivos.map((p) => getProductoId(p))), [inactivos]);

  // Fuente de la tabla según el filtro de estado: el resto del modal trabaja sobre esta lista.
  const productos = useMemo(() => {
    if (estadoFiltro === 'INACTIVOS') return inactivos;
    if (estadoFiltro === 'TODOS') return [...productosActivos, ...inactivos];
    return productosActivos;
  }, [estadoFiltro, productosActivos, inactivos]);

  const [scannerActivo, setScannerActivo] = useState(false);

  const ultimoCambioRef = useRef<number>(0);

  const isScanRef = useRef(false);

  const scannerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [barcodePreview, setBarcodePreview] = useState<BackendProducto | null>(null);

  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());

  // Parametrización del tipo de producto de los SKU marcados (uno o varios a la vez).
  const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);

  const [tipoAsignar, setTipoAsignar] = useState('');

  const [asignandoTipo, setAsignandoTipo] = useState(false);

  const [exportando, setExportando] = useState(false);

  const [importando, setImportando] = useState(false);

  const [refrescando, setRefrescando] = useState(false);

  const [generandoCodigos, setGenerandoCodigos] = useState(false);

  const [resultadoImport, setResultadoImport] = useState<{ total: number; insertados: number; errores: { fila: number; error: string }[] } | null>(null);

  const [errorImport, setErrorImport] = useState<string | null>(null);

  const [confirmEliminar, setConfirmEliminar] = useState<BackendProducto[] | null>(null);

  const [confirmReactivar, setConfirmReactivar] = useState<BackendProducto | null>(null);

  const [reactivando, setReactivando] = useState(false);

  const [eliminando, setEliminando] = useState(false);

  const [previewGeneracion, setPreviewGeneracion] = useState<Array<{ producto: BackendProducto; codigoBarras: string; formato: string | null }> | null>(null);

  const [confirmEliminarCodigo, setConfirmEliminarCodigo] = useState<BackendProducto[] | null>(null);

  const [eliminandoCodigo, setEliminandoCodigo] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);

  const filtroInputRef = useRef<HTMLInputElement>(null);


  // Devuelve el foco al input de lectura tras cerrar un sub-diálogo o completar
  // una acción de la barra (Actualizar/Exportar/Importar), para que la pistola
  // láser no termine "presionando" un botón vecino en la siguiente lectura.
  const refocarInputFiltro = (): void => {
    requestAnimationFrame(() => filtroInputRef.current?.focus());
  };


  useEffect(() => {
    if (!open || !puedeGestionarSku) return undefined;
    let cancelled = false;
    productosService.listarTiposProducto()
      .then((tipos) => { if (!cancelled) setTiposProducto(tipos.filter((t) => t.estado !== false)); })
      .catch(() => { if (!cancelled) toast.error('No se pudieron cargar los tipos de producto.'); });
    return () => { cancelled = true; };
  }, [open, puedeGestionarSku]);


  const asignarTipoSeleccionados = async (): Promise<void> => {
    if (!tipoAsignar || asignandoTipo || seleccionados.size === 0) return;
    setAsignandoTipo(true);
    try {
      const r = await productosService.actualizarTipoMasivo([...seleccionados], tipoAsignar);
      toast.success(r.actualizados > 0
        ? `Tipo ${r.tipo} asignado a ${r.actualizados} SKU${r.sinCambio ? ` (${r.sinCambio} ya lo tenían)` : ''}.`
        : `Los SKU seleccionados ya tenían el tipo ${r.tipo}.`);
      setTipoAsignar('');
      await onRefresh?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo asignar el tipo.');
    } finally {
      setAsignandoTipo(false);
    }
  };


  // Al abrir (o cambiar el filtro inicial): reinicia el estado visible durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, initialFiltro], () => {
    if (open) {
      setFiltro(initialFiltro ?? '');
      setTipoFiltro(TIPO_TODOS);
      setBarcodePreview(null);
      setSeleccionados(new Set());
      setConfirmEliminar(null);
      setScannerActivo(false);
    }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (open) {
      isScanRef.current = false;
    }
    if (!open) {
      if (scannerTimeoutRef.current) clearTimeout(scannerTimeoutRef.current);
    }

  }, [open, initialFiltro]);


  useEffect(() => () => {
    if (scannerTimeoutRef.current) clearTimeout(scannerTimeoutRef.current);
  }, []);


  const handleFiltroChange = (valor: string): void => {
    const ahora = Date.now();
    const delta = ahora - ultimoCambioRef.current;
    ultimoCambioRef.current = ahora;

    // Pistola láser: 1 carácter nuevo y llegó muy rápido
    const esRapido = delta < 50 && valor.length === filtro.length + 1;

    if (esRapido) {
      isScanRef.current = true;
      setScannerActivo(true);
      if (scannerTimeoutRef.current) clearTimeout(scannerTimeoutRef.current);
      scannerTimeoutRef.current = setTimeout(() => {
        isScanRef.current = false;
        setScannerActivo(false);
      }, 500);
    } else if (delta > 150) {
      // Pausa larga → escritura manual
      isScanRef.current = false;
      setScannerActivo(false);
      if (scannerTimeoutRef.current) clearTimeout(scannerTimeoutRef.current);
    }
    setFiltro(valor);
  };


  const handleExportar = async (): Promise<void> => {
    if (!onExportarExcel || exportando) return;
    setExportando(true);
    const tipo = tipoFiltro !== TIPO_TODOS ? tipoFiltro : undefined;
    const productosMarcados = productos.filter((producto) => seleccionados.has(getProductoId(producto)));
    try {
      await onExportarExcel({ tipo, productos: productosMarcados });
    } finally {
      setExportando(false);
      refocarInputFiltro();
    }
  };


  const handleImportarArchivo = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !onImportarExcel) return;
    e.target.value = '';
    setImportando(true);
    setErrorImport(null);
    try {
      const result = await onImportarExcel(file);
      setResultadoImport(result);
    } catch (error) {
      setErrorImport(
        error instanceof Error && error.message
          ? error.message
          : 'No se pudo procesar el archivo por un error del importador.',
      );
    } finally {
      setImportando(false);
      refocarInputFiltro();
    }
  };


  const tiposDisponibles = useMemo(() => {
    const tipos = new Set<string>();
    productos.forEach((producto) => {
      const tipo = String(producto.tipo || '').trim();
      if (tipo) tipos.add(tipo);
    });
    return Array.from(tipos).sort((a, b) => a.localeCompare(b));
  }, [productos]);


  const productosFiltrados = useMemo(() => {
    const query = filtro.trim().toLowerCase();
    const queryDigits = query.replace(/\D/g, '');
    return productos.filter((producto) => {
      if (tipoFiltro !== TIPO_TODOS && String(producto.tipo || '') !== tipoFiltro) return false;
      if (!query) return true;
      const sku = String(producto.sku || '').toLowerCase();
      const nombre = String(producto.nombre || '').toLowerCase();
      const codigoBarras = String(producto.codigoBarras || '').toLowerCase();
      return sku.includes(query)
        || nombre.includes(query)
        || codigoBarras.includes(query)
        || (!!queryDigits && codigoBarras.includes(queryDigits));
    });
  }, [filtro, tipoFiltro, productos]);


  const toggleSeleccion = (id: string): void => {
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };


  const todosSeleccionados = productosFiltrados.length > 0
    && productosFiltrados.every((p) => seleccionados.has(getProductoId(p)));


  const toggleTodos = (): void => {
    if (todosSeleccionados) {
      setSeleccionados(new Set());
    } else {
      setSeleccionados(new Set(productosFiltrados.map((p) => getProductoId(p))));
    }
  };


  const productosSeleccionados = useMemo(
    () => productos.filter((p) => seleccionados.has(getProductoId(p))),
    [productos, seleccionados],
  );


  const tieneCodigoRegistrado = useCallback((p: BackendProducto): boolean => {
    if (!String(p.codigoBarras || '').trim()) return false;
    if (!codigosRegistrados) return true;
    return codigosRegistrados.has(getProductoId(p));
  }, [codigosRegistrados]);


  const productosSeleccionadosSinCodigo = useMemo(
    () => productosSeleccionados.filter((p) => !tieneCodigoRegistrado(p)),
    [productosSeleccionados, tieneCodigoRegistrado],
  );


  const productosSeleccionadosConCodigo = useMemo(
    () => productosSeleccionados.filter((p) => tieneCodigoRegistrado(p)),
    [productosSeleccionados, tieneCodigoRegistrado],
  );


  const handleConfirmarEliminarCodigo = (): void => {
    if (!confirmEliminarCodigo || eliminandoCodigo || !onEliminarCodigoBarras) return;
    const productos = confirmEliminarCodigo;
    setConfirmEliminarCodigo(null);
    setEliminandoCodigo(true);
    onEliminarCodigoBarras(productos).finally(() => { setEliminandoCodigo(false); refocarInputFiltro(); });
  };


  // Calcula los códigos candidatos y muestra el preview antes de confirmar
  const handleAbrirPreview = (): void => {
    if (!onGenerarCodigosMasivo || generandoCodigos || productosSeleccionadosSinCodigo.length === 0) return;
    const usados = new Set(
      productos
        .filter((p) => tieneCodigoRegistrado(p))
        .map((p) => normalizarCodigoBarrasAlfanumerico(String(p.codigoBarras || '')))
        .filter(Boolean),
    );
    const preview = productosSeleccionadosSinCodigo.map((producto) => {
      const codigo = generarCodigoBarrasDesdeSkú(producto.sku || '', usados);
      usados.add(codigo);
      const formato = inferirFormatoCodigoBarras(codigo, null);
      return { producto, codigoBarras: codigo, formato: formato ?? null };
    });
    setPreviewGeneracion(preview);
  };


  const handleConfirmarGeneracion = (): void => {
    if (!previewGeneracion || !onGenerarCodigosMasivo) return;
    const asignaciones = previewGeneracion.map(({ producto, codigoBarras }) => ({ producto, codigoBarras }));
    setPreviewGeneracion(null); // cierra el dialog de preview de inmediato
    setGenerandoCodigos(true);
    onGenerarCodigosMasivo(asignaciones).finally(() => { setGenerandoCodigos(false); refocarInputFiltro(); });
  };


  const aplicarUnico = (): void => {
    if (productosSeleccionados.length !== 1) return;
    onSelectSku(productosSeleccionados[0]);
    setBarcodePreview(null);
    setSeleccionados(new Set());
  };


  const handleConfirmarEliminar = async (): Promise<void> => {
    if (!confirmEliminar || eliminando) return;
    const productosAEliminar = confirmEliminar;
    const esEliminacionMasiva = productosAEliminar.length > 1;
    if (esEliminacionMasiva) {
      setConfirmEliminar(null);
      refocarInputFiltro();
    }
    setEliminando(true);
    try {
      if (productosAEliminar.length === 1) {
        await onEliminarSku(productosAEliminar[0]);
      } else if (onEliminarSkusMasivo) {
        await onEliminarSkusMasivo(productosAEliminar);
      } else {
        for (const p of productosAEliminar) {
          await onEliminarSku(p);
        }
      }
      const idsEliminados = new Set(productosAEliminar.map((p) => getProductoId(p)));
      setSeleccionados((prev) => {
        const next = new Set(prev);
        idsEliminados.forEach((id) => next.delete(id));
        return next;
      });
      if (!esEliminacionMasiva) setConfirmEliminar(null);
    } catch {
      // El padre ya muestra el toast de error
    } finally {
      setEliminando(false);
      refocarInputFiltro();
    }
  };


  // Label inteligente: muestra los SKUs si son 1 o 2, de lo contrario solo el conteo
  const labelSeleccionados = useMemo(() => {
    const n = productosSeleccionados.length;
    if (n === 0) return '';
    if (n <= 2) {
      return productosSeleccionados.map((p) => p.sku || p.nombre || getProductoId(p)).join(', ');
    }
    return `${n} SKUs seleccionados`;
  }, [productosSeleccionados]);

  return {
    idsInactivos,
    productos,
    isScanRef,
    importInputRef,
    filtroInputRef,
    refocarInputFiltro,
    asignarTipoSeleccionados,
    handleFiltroChange,
    handleExportar,
    handleImportarArchivo,
    tiposDisponibles,
    productosFiltrados,
    toggleSeleccion,
    todosSeleccionados,
    toggleTodos,
    productosSeleccionados,
    tieneCodigoRegistrado,
    productosSeleccionadosSinCodigo,
    productosSeleccionadosConCodigo,
    handleConfirmarEliminarCodigo,
    handleAbrirPreview,
    handleConfirmarGeneracion,
    aplicarUnico,
    handleConfirmarEliminar,
    labelSeleccionados,
    filtro,
    setFiltro,
    tipoFiltro,
    setTipoFiltro,
    estadoFiltro,
    setEstadoFiltro,
    scannerActivo,
    setScannerActivo,
    barcodePreview,
    setBarcodePreview,
    seleccionados,
    setSeleccionados,
    tiposProducto,
    tipoAsignar,
    setTipoAsignar,
    asignandoTipo,
    exportando,
    importando,
    refrescando,
    setRefrescando,
    generandoCodigos,
    resultadoImport,
    setResultadoImport,
    errorImport,
    confirmEliminar,
    setConfirmEliminar,
    confirmReactivar,
    setConfirmReactivar,
    reactivando,
    setReactivando,
    eliminando,
    previewGeneracion,
    setPreviewGeneracion,
    confirmEliminarCodigo,
    setConfirmEliminarCodigo,
    eliminandoCodigo,
  };
}

/** Forma del estado y acciones que devuelve `useInventarioSkuCatalogoModal` (la usan los componentes de sección). */
export type InventarioSkuCatalogoModalEstado = ReturnType<typeof useInventarioSkuCatalogoModal>;
