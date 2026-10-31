import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Download,
  Info,
  Package,
  Pencil,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Wand2,
  Zap,
} from 'lucide-react';
import productosService, { type BackendProducto, type BackendTipoProducto } from '@/app/services/productosService';
import { toast } from 'react-toastify';
import {
  BarcodePreview,
  generarCodigoBarrasDesdeSkú,
  getProductoId,
  imprimirCodigoBarrasSku,
  imprimirMultiplesCodigosBarras,
  inferirFormatoCodigoBarras,
  normalizarCodigoBarrasAlfanumerico,
} from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GovernedButton, INVENTORY_SKU_ACTION_IDS } from '@/app/presentation/actions';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const TIPO_TODOS = 'TODOS';

const MONEY = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export type InventarioSkuCatalogoModalProps = {
  open: boolean;
  saving?: boolean;
  productos: BackendProducto[];
  /** SKUs inactivos (catálogo inactivo o producto desactivado): solo se muestran con el filtro de estado. */
  productosInactivos?: BackendProducto[];
  codigosRegistrados?: Set<string>;
  puedeGestionarSku?: boolean;
  /** Código pre-cargado al abrir (ej: desde pistola láser global) */
  initialFiltro?: string;
  onOpenChange: (open: boolean) => void;
  onSelectSku: (producto: BackendProducto) => void;
  onEditSku?: (producto: BackendProducto) => void;
  onDesactivarSku: (producto: BackendProducto) => Promise<void>;
  onReactivarSku?: (producto: BackendProducto) => Promise<void>;
  onEliminarSku: (producto: BackendProducto) => Promise<void>;
  onEliminarSkusMasivo?: (productos: BackendProducto[]) => Promise<void>;
  onGenerarCodigoBarras: (producto: BackendProducto) => Promise<void>;
  onRefresh?: () => Promise<void>;
  onExportarExcel?: (opciones: { tipo?: string; productos: BackendProducto[] }) => Promise<void>;
  onImportarExcel?: (file: File) => Promise<{ total: number; insertados: number; errores: { fila: number; error: string }[] }>;
  onGenerarCodigosMasivo?: (asignaciones: Array<{ producto: BackendProducto; codigoBarras: string }>) => Promise<void>;
  onEliminarCodigoBarras?: (productos: BackendProducto[]) => Promise<void>;
};

export default function InventarioSkuCatalogoModal({
  open,
  saving = false,
  productos: productosActivos,
  productosInactivos,
  codigosRegistrados,
  puedeGestionarSku = false,
  initialFiltro,
  onOpenChange,
  onSelectSku,
  onEditSku,
  onDesactivarSku,
  onReactivarSku,
  onEliminarSku,
  onEliminarSkusMasivo,
  onGenerarCodigoBarras,
  onRefresh,
  onExportarExcel,
  onImportarExcel,
  onGenerarCodigosMasivo,
  onEliminarCodigoBarras,
}: InventarioSkuCatalogoModalProps): React.ReactElement {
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

  useEffect(() => {
    if (open) {
      setFiltro(initialFiltro ?? '');
      setTipoFiltro(TIPO_TODOS);
      setBarcodePreview(null);
      setSeleccionados(new Set());
      setConfirmEliminar(null);
      setScannerActivo(false);
      isScanRef.current = false;
    }
    if (!open) {
      if (scannerTimeoutRef.current) clearTimeout(scannerTimeoutRef.current);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const tieneCodigoRegistrado = (p: BackendProducto): boolean => {
    if (!String(p.codigoBarras || '').trim()) return false;
    if (!codigosRegistrados) return true;
    return codigosRegistrados.has(getProductoId(p));
  };

  const productosSeleccionadosSinCodigo = useMemo(
    () => productosSeleccionados.filter((p) => !tieneCodigoRegistrado(p)),
    [productosSeleccionados, codigosRegistrados],
  );

  const productosSeleccionadosConCodigo = useMemo(
    () => productosSeleccionados.filter((p) => tieneCodigoRegistrado(p)),
    [productosSeleccionados, codigosRegistrados],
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

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[92dvh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Visualizador de SKU creados
            </DialogTitle>
            <DialogDescription>
              Escanea un codigo de barras o busca manualmente por SKU, codigo o nombre.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={filtroInputRef}
                  autoFocus
                  value={filtro}
                  onChange={(event) => handleFiltroChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    const query = filtro.trim().toUpperCase();
                    if (isScanRef.current && query) {
                      // Pistola: match exacto por código de barras primero, luego primer resultado
                      const exacto = productosFiltrados.find(
                        (p) => String(p.codigoBarras || '').toUpperCase() === query,
                      );
                      const target = exacto ?? (productosFiltrados.length >= 1 ? productosFiltrados[0] : null);
                      if (target) {
                        onSelectSku(target);
                        setFiltro('');
                        setScannerActivo(false);
                        isScanRef.current = false;
                      }
                      return;
                    }
                    if (productosFiltrados.length !== 1) return;
                    onSelectSku(productosFiltrados[0]);
                    setFiltro('');
                  }}
                  className={`pl-9 ${scannerActivo ? 'pr-32' : 'pr-3'}`}
                  placeholder="Escanea codigo de barras o escribe nombre/SKU"
                />
                {scannerActivo && (
                  <span className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-full border border-success bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
                    <Zap className="h-3 w-3 animate-pulse" />
                    Escaneando...
                  </span>
                )}
              </div>
              <Select
                value={tipoFiltro}
                onValueChange={(value) => {
                  setTipoFiltro(value);
                  setSeleccionados(new Set());
                }}
              >
                <SelectTrigger className="h-9 w-full md:w-44">
                  <SelectValue placeholder="Tipo de producto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TIPO_TODOS}>Todos los tipos</SelectItem>
                  {tiposDisponibles.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={estadoFiltro}
                onValueChange={(value) => {
                  setEstadoFiltro(value as 'ACTIVOS' | 'INACTIVOS' | 'TODOS');
                  setTipoFiltro(TIPO_TODOS);
                  setSeleccionados(new Set());
                }}
              >
                <SelectTrigger className="h-9 w-full md:w-40" aria-label="Filtrar por estado">
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVOS">Activos</SelectItem>
                  <SelectItem value="INACTIVOS">Inactivos</SelectItem>
                  <SelectItem value="TODOS">Todos los estados</SelectItem>
                </SelectContent>
              </Select>
              <Badge variant="secondary" className="h-9 justify-center rounded-md px-3">
                {productosFiltrados.length} de {productos.length}
              </Badge>
              <div className="flex gap-2">
                {onRefresh && (
                  <GovernedButton
                    actionId={INVENTORY_SKU_ACTION_IDS.REFRESH_CATALOG}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={refrescando}
                    onClick={async () => {
                      setRefrescando(true);
                      try { await onRefresh(); } finally { setRefrescando(false); refocarInputFiltro(); }
                    }}
                    title="Actualizar lista desde la base de datos"
                  >
                    <RefreshCw className={`mr-2 h-4 w-4 ${refrescando ? 'animate-spin' : ''}`} />
                    {refrescando ? 'Actualizando…' : 'Actualizar'}
                  </GovernedButton>
                )}
              </div>
              {(onExportarExcel || onImportarExcel) && (
                <div className="flex gap-2">
                  {onExportarExcel && (
                    <GovernedButton
                      actionId={INVENTORY_SKU_ACTION_IDS.EXPORT_CATALOG}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={exportando}
                      onClick={() => void handleExportar()}
                      title={seleccionados.size > 0
                        ? `Exportar ${seleccionados.size} producto(s) seleccionado(s)`
                        : tipoFiltro !== TIPO_TODOS
                          ? `Descargar plantilla para el tipo ${tipoFiltro}` 
                          : 'Descargar plantilla de importacion'}
                    >
                      <Download className="mr-2 h-4 w-4" />
{exportando
                        ? 'Exportando...'
                        : seleccionados.size > 0
                          ? `Exportar (${seleccionados.size})`
                          : 'Descargar plantilla'}
                    </GovernedButton>
                  )}
                  {onImportarExcel && (
                    <>
                      <input
                        ref={importInputRef}
                        type="file"
                        accept=".xlsx,.json,application/json"
                        className="hidden"
                        onChange={(e) => void handleImportarArchivo(e)}
                      />
                      <GovernedButton
                        actionId={INVENTORY_SKU_ACTION_IDS.IMPORT_CATALOG}
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={importando}
                        onClick={() => importInputRef.current?.click()}
                        title="Importar productos desde Excel o JSON"
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        {importando ? 'Importando…' : 'Importar'}
                      </GovernedButton>
                    </>
                  )}
                </div>
              )}
            </div>

            {resultadoImport && (
              <div className={`rounded-md border px-4 py-3 text-sm text-foreground ${resultadoImport.errores.length > 0 ? 'border-warning/30 bg-warning/10' : 'border-success/30 bg-success/10'}`} role="status">
                <p className="font-semibold">
                  {resultadoImport.errores.length > 0
                    ? `Importación parcial: ${resultadoImport.insertados} de ${resultadoImport.total} registros importados`
                    : `Importación completada: ${resultadoImport.insertados} de ${resultadoImport.total} registros importados`}
                </p>
                {resultadoImport.errores.length > 0 && (
                  <div className="mt-2 text-xs">
                    <p className="font-medium">
                      Cola de revisión: {resultadoImport.errores.length} registro(s) pendientes de decisión.
                    </p>
                    <p>Corrige las filas en el archivo y vuelve a importarlo, o descarta esta cola.</p>
                    <ul className="mt-2 max-h-32 list-disc overflow-y-auto pl-4">
                      {resultadoImport.errores.map((e) => (
                        <li key={`${e.fila}-${e.error}`}>Fila {e.fila}: {e.error}</li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={importando}
                        onClick={() => importInputRef.current?.click()}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        Volver a importar corregido
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={importando}
                        onClick={() => setResultadoImport(null)}
                      >
                        Descartar pendientes
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {errorImport && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
                <p className="font-semibold">No se pudo importar el archivo</p>
                <p className="mt-1 text-xs">{errorImport}</p>
                <p className="mt-1 text-xs">Verifica el formato y las columnas del archivo. Si los datos son correctos, informa este mensaje al soporte técnico.</p>
              </div>
            )}

            <div className="max-h-[52vh] overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={todosSeleccionados}
                        onCheckedChange={toggleTodos}
                        aria-label="Seleccionar todos"
                      />
                    </TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Codigo de barras</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Unidad</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead className="text-right">Accion</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {productosFiltrados.map((producto) => {
                    const id = getProductoId(producto) || producto.sku || producto.nombre || '';
                    const checked = seleccionados.has(id);
                    return (
                      <TableRow
                        key={id}
                        data-state={checked ? 'selected' : undefined}
                        className={checked ? 'bg-primary/5' : undefined}
                      >
                        <TableCell>
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggleSeleccion(id)}
                            aria-label={`Seleccionar ${producto.sku || producto.nombre}`}
                          />
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">{producto.sku || '-'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Barcode className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <div className="space-y-2">
                              {tieneCodigoRegistrado(producto) ? (
                                <button
                                  type="button"
                                  className="rounded border border-transparent p-1 text-left transition hover:border-primary/40 hover:bg-background/70"
                                  title="Ver e imprimir codigo"
                                  onClick={() => setBarcodePreview(producto)}
                                >
                                  <BarcodePreview codigo={producto.codigoBarras} formato={producto.formatoCodigoBarras} />
                                </button>
                              ) : (
                                <BarcodePreview codigo={undefined} formato={undefined} />
                              )}
                              {!tieneCodigoRegistrado(producto) && puedeGestionarSku && (
                                <GovernedButton
                                  actionId={INVENTORY_SKU_ACTION_IDS.GENERATE_BARCODE}
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs"
                                  disabled={saving}
                                  onClick={() => void onGenerarCodigoBarras(producto)}
                                >
                                  Generar codigo
                                </GovernedButton>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="font-medium">
                              {producto.nombre}
                              {idsInactivos.has(getProductoId(producto)) ? (
                                <Badge variant="outline" className="ml-2 align-middle text-[10px] text-destructive">Inactivo</Badge>
                              ) : null}
                            </p>
                            <p className="line-clamp-1 text-xs text-muted-foreground">{producto.descripcion || producto.descripcionCorta || 'Sin descripcion'}</p>
                          </div>
                        </TableCell>
                        <TableCell><Badge variant="outline">{producto.tipo || '-'}</Badge></TableCell>
                        <TableCell><Badge variant="outline">{producto.unidadMedida || 'UNIDAD'}</Badge></TableCell>
                        <TableCell>{MONEY.format(Number(producto.precio || 0))}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <GovernedButton
                              actionId={INVENTORY_SKU_ACTION_IDS.VIEW_DETAILS}
                              type="button"
                              variant="outline"
                              size="icon"
                              title="Detalles del SKU"
                              onClick={() => setBarcodePreview(producto)}
                            >
                              <Info className="h-4 w-4" />
                            </GovernedButton>
                            {puedeGestionarSku && (
                              <>
                                {idsInactivos.has(getProductoId(producto)) ? (
                                  onReactivarSku && (
                                    <GovernedButton
                                      actionId={INVENTORY_SKU_ACTION_IDS.DEACTIVATE}
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      disabled={saving}
                                      title="Reactivar SKU"
                                      onClick={() => setConfirmReactivar(producto)}
                                    >
                                      <RotateCcw className="h-4 w-4" />
                                    </GovernedButton>
                                  )
                                ) : (
                                  <GovernedButton
                                    actionId={INVENTORY_SKU_ACTION_IDS.DEACTIVATE}
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    disabled={saving}
                                    title="Desactivar SKU"
                                    onClick={() => void onDesactivarSku(producto)}
                                  >
                                    <AlertTriangle className="h-4 w-4" />
                                  </GovernedButton>
                                )}
                                <GovernedButton
                                  actionId={INVENTORY_SKU_ACTION_IDS.DELETE}
                                  type="button"
                                  variant="destructive"
                                  size="icon"
                                  disabled={saving}
                                  title="Eliminar SKU"
                                  onClick={() => setConfirmEliminar([producto])}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </GovernedButton>
                                {onEditSku && (
                                  <GovernedButton
                                    actionId={INVENTORY_SKU_ACTION_IDS.EDIT}
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    disabled={saving}
                                    title="Editar SKU"
                                    onClick={() => onEditSku(producto)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </GovernedButton>
                                )}
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {productosFiltrados.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                        No se encontraron SKU con ese filtro.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {seleccionados.size > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-md border border-primary/30 bg-primary/5 px-4 py-2">
                <span className="min-w-0 truncate text-sm font-medium" title={labelSeleccionados}>
                  {labelSeleccionados}
                  {productosSeleccionadosSinCodigo.length > 0 && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      ({productosSeleccionadosSinCodigo.length} sin codigo)
                    </span>
                  )}
                </span>
                <div className="flex shrink-0 gap-2">
                  {seleccionados.size === 1 && (
                    <Button type="button" size="sm" onClick={aplicarUnico}>
                      Seleccionar
                    </Button>
                  )}
                  {onGenerarCodigosMasivo && productosSeleccionadosSinCodigo.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={generandoCodigos || saving}
                      onClick={handleAbrirPreview}
                    >
                      <Wand2 className="mr-2 h-4 w-4" />
                      {generandoCodigos
                        ? 'Generando…'
                        : `Generar ${productosSeleccionadosSinCodigo.length === 1 ? 'codigo' : `${productosSeleccionadosSinCodigo.length} codigos`}`}
                    </Button>
                  )}
                  {onEliminarCodigoBarras && productosSeleccionadosConCodigo.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      className="border-destructive/50 text-destructive hover:bg-destructive/10"
                      onClick={() => setConfirmEliminarCodigo(productosSeleccionadosConCodigo)}
                    >
                      <Barcode className="mr-2 h-4 w-4" />
                      {productosSeleccionadosConCodigo.length === 1
                        ? 'Eliminar codigo'
                        : `Eliminar ${productosSeleccionadosConCodigo.length} codigos`}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => imprimirMultiplesCodigosBarras(productosSeleccionados)}
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Imprimir {seleccionados.size} {seleccionados.size === 1 ? 'etiqueta' : 'etiquetas'}
                  </Button>
                  {puedeGestionarSku && (
                    <div className="flex items-center gap-2">
                      <Select value={tipoAsignar} onValueChange={setTipoAsignar} disabled={asignandoTipo || saving}>
                        <SelectTrigger className="h-8 w-44 text-sm" aria-label="Tipo de producto a asignar">
                          <SelectValue placeholder="Tipo de producto" />
                        </SelectTrigger>
                        <SelectContent>
                          {tiposProducto.map((t) => (
                            <SelectItem key={t.codigo} value={t.codigo}>{t.nombre || t.codigo}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={!tipoAsignar || asignandoTipo || saving}
                        onClick={() => void asignarTipoSeleccionados()}
                      >
                        {asignandoTipo
                          ? 'Asignando…'
                          : `Asignar tipo${seleccionados.size > 1 ? ` (${seleccionados.size})` : ''}`}
                      </Button>
                    </div>
                  )}
                  {puedeGestionarSku && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={saving}
                      onClick={() => setConfirmEliminar(productosSeleccionados)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Eliminar {seleccionados.size > 1 ? `(${seleccionados.size})` : ''}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de detalles del SKU */}
      <Dialog
        open={Boolean(barcodePreview)}
        onOpenChange={(nextOpen) => { if (!nextOpen) { setBarcodePreview(null); refocarInputFiltro(); } }}
      >
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Barcode className="h-5 w-5" />
              Detalles del SKU
            </DialogTitle>
            <DialogDescription>
              Visualiza la etiqueta antes de imprimirla.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-md border bg-card p-5 text-center text-foreground">
              <p className="text-sm font-semibold">{barcodePreview?.sku || 'SKU'}</p>
              <p className="mb-1 text-xs font-medium uppercase">{barcodePreview?.nombre || 'Producto'}</p>
              <p className="mb-3 text-xs text-muted-foreground">{barcodePreview?.descripcion || barcodePreview?.descripcionCorta || ''}</p>
              <div className="mb-2 flex justify-center">
                <BarcodePreview
                  codigo={barcodePreview && tieneCodigoRegistrado(barcodePreview) ? barcodePreview.codigoBarras : undefined}
                  formato={barcodePreview && tieneCodigoRegistrado(barcodePreview) ? barcodePreview.formatoCodigoBarras : undefined}
                />
              </div>
              <div className="flex justify-center gap-4 text-xs text-muted-foreground">
                <span>Unidad: <strong>{barcodePreview?.unidadMedida || 'UNIDAD'}</strong></span>
                <span>Precio: <strong>{MONEY.format(Number(barcodePreview?.precio || 0))}</strong></span>
                <span>Tipo: <strong>{barcodePreview?.tipo || '-'}</strong></span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => { setBarcodePreview(null); refocarInputFiltro(); }}>
                Cerrar
              </Button>
              {barcodePreview ? (
                <Button type="button" onClick={() => imprimirCodigoBarrasSku(barcodePreview)}>
                  <Printer className="mr-2 h-4 w-4" />
                  Imprimir etiqueta
                </Button>
              ) : null}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmación de reactivación */}
      <AlertDialog
        open={Boolean(confirmReactivar)}
        onOpenChange={(isOpen) => { if (!isOpen && !reactivando) { setConfirmReactivar(null); refocarInputFiltro(); } }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-primary" />
              Reactivar SKU
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  El SKU volverá a estar activo en inventario y disponible para movimientos, compras y ventas.
                </p>
                {confirmReactivar && (
                  <div className="space-y-3 rounded-md border border-primary/30 bg-primary/5 p-4 text-foreground">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Producto a reactivar</p>
                      <p className="mt-1 text-base font-semibold">{confirmReactivar.nombre || 'Sin nombre'}</p>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                      <div>
                        <dt className="text-muted-foreground">SKU</dt>
                        <dd className="break-all font-mono font-semibold">{confirmReactivar.sku || 'Sin SKU'}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Precio</dt>
                        <dd className="font-semibold">{MONEY.format(Number(confirmReactivar.precio || 0))}</dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={reactivando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={reactivando}
              onClick={(e) => {
                e.preventDefault();
                if (!confirmReactivar || !onReactivarSku) return;
                setReactivando(true);
                void onReactivarSku(confirmReactivar).finally(() => {
                  setReactivando(false);
                  setConfirmReactivar(null);
                  refocarInputFiltro();
                });
              }}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              {reactivando ? 'Reactivando…' : 'Reactivar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog de confirmación de eliminación */}
      <AlertDialog
        open={Boolean(confirmEliminar)}
        onOpenChange={(isOpen) => { if (!isOpen && !eliminando) { setConfirmEliminar(null); refocarInputFiltro(); } }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              {(confirmEliminar?.length ?? 0) > 1
                ? `Eliminar ${confirmEliminar?.length} SKUs`
                : 'Eliminar SKU'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {(confirmEliminar?.length ?? 0) === 1
                    ? 'Solo se puede eliminar si el SKU no tiene transacciones de inventario. Esta accion no se puede deshacer.'
                    : `Solo se eliminaran los SKU que no tengan transacciones de inventario. Esta accion no se puede deshacer.`}
                </p>
                {confirmEliminar && confirmEliminar.length === 1 && (() => {
                  const producto = confirmEliminar[0];
                  return (
                    <div className="space-y-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-foreground">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Producto a eliminar</p>
                        <p className="mt-1 text-base font-semibold">{producto.nombre || 'Sin nombre'}</p>
                        {(producto.descripcion || producto.descripcionCorta) && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {producto.descripcion || producto.descripcionCorta}
                          </p>
                        )}
                      </div>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                        <div>
                          <dt className="text-muted-foreground">SKU</dt>
                          <dd className="break-all font-mono font-semibold">{producto.sku || 'Sin SKU'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Codigo de barras</dt>
                          <dd className="break-all font-mono font-semibold">{producto.codigoBarras || 'Sin codigo'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Tipo</dt>
                          <dd className="font-semibold">{producto.tipo || '-'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Unidad</dt>
                          <dd className="font-semibold">{producto.unidadMedida || 'UNIDAD'}</dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-muted-foreground">Precio</dt>
                          <dd className="text-sm font-semibold">{MONEY.format(Number(producto.precio || 0))}</dd>
                        </div>
                      </dl>
                    </div>
                  );
                })()}
                {confirmEliminar && confirmEliminar.length > 1 && (
                  <div className="max-h-52 divide-y divide-destructive/10 overflow-y-auto rounded-md border border-destructive/20 bg-destructive/5">
                    {(confirmEliminar.length > 4
                      ? confirmEliminar.slice(0, 3)
                      : confirmEliminar
                    ).map((p) => (
                      <div key={getProductoId(p)} className="flex items-center gap-3 px-3 py-2">
                        <span className="font-mono text-xs font-bold text-destructive">{p.sku || '-'}</span>
                        <span className="min-w-0 truncate text-xs text-muted-foreground">{p.nombre}</span>
                      </div>
                    ))}
                    {confirmEliminar.length > 4 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">
                        ...y {confirmEliminar.length - 3} SKU{confirmEliminar.length - 3 !== 1 ? 's' : ''} mas
                      </div>
                    )}
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={eliminando}
              onClick={(e) => { e.preventDefault(); void handleConfirmarEliminar(); }}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {eliminando
                ? 'Eliminando…'
                : confirmEliminar && confirmEliminar.length > 1
                  ? `Eliminar ${confirmEliminar.length} SKUs`
                  : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmación de eliminación de códigos de barras */}
      <AlertDialog
        open={Boolean(confirmEliminarCodigo)}
        onOpenChange={(isOpen) => { if (!isOpen && !eliminandoCodigo) { setConfirmEliminarCodigo(null); refocarInputFiltro(); } }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Barcode className="h-5 w-5" />
              {(confirmEliminarCodigo?.length ?? 0) > 1
                ? `Eliminar ${confirmEliminarCodigo?.length} códigos de barras`
                : 'Eliminar código de barras'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {(confirmEliminarCodigo?.length ?? 0) === 1
                    ? 'Se eliminará el código de barras del SKU. El producto se conserva.'
                    : `Se eliminarán los códigos de barras de ${confirmEliminarCodigo?.length} SKUs. Los productos se conservan.`}
                  {' '}Esta acción no se puede deshacer.
                </p>
                {confirmEliminarCodigo && confirmEliminarCodigo.length > 0 && (
                  <div className="max-h-44 overflow-y-auto rounded-md border border-destructive/20 bg-destructive/5">
                    {(confirmEliminarCodigo.length > 4
                      ? confirmEliminarCodigo.slice(0, 3)
                      : confirmEliminarCodigo
                    ).map((p) => (
                      <div key={getProductoId(p)} className="flex items-start gap-3 border-b border-destructive/10 px-3 py-2 last:border-0">
                        <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-destructive">{p.sku || '-'}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium">{p.nombre}</p>
                          <p className="font-mono text-[11px] text-muted-foreground">{p.codigoBarras || ''}</p>
                        </div>
                      </div>
                    ))}
                    {confirmEliminarCodigo.length > 4 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">
                        …y {confirmEliminarCodigo.length - 3} código{confirmEliminarCodigo.length - 3 !== 1 ? 's' : ''} más
                      </div>
                    )}
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => { e.preventDefault(); handleConfirmarEliminarCodigo(); }}
            >
              <Barcode className="mr-2 h-4 w-4" />
              {confirmEliminarCodigo && confirmEliminarCodigo.length > 1
                ? `Eliminar ${confirmEliminarCodigo.length} códigos`
                : 'Eliminar código'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Preview de generación masiva de códigos */}
      <AlertDialog
        open={Boolean(previewGeneracion)}
        onOpenChange={(o) => { if (!o) { setPreviewGeneracion(null); refocarInputFiltro(); } }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5" />
              Vista previa — Generación de códigos
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  Se asignarán <strong>{previewGeneracion?.length ?? 0}</strong> códigos de barras.
                  Verifica que los SKU y códigos sean correctos antes de confirmar.
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">
                    {previewGeneracion?.length ?? 0} a generar
                  </span>
                  {productosSeleccionados.length > (previewGeneracion?.length ?? 0) && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                      {productosSeleccionados.length - (previewGeneracion?.length ?? 0)} ya tienen código (se omiten)
                    </span>
                  )}
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="max-h-[40vh] overflow-auto rounded-md border text-sm">
            <table className="w-full caption-bottom">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm">
                <tr className="border-b">
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">SKU</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">Producto</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">Código generado</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">Formato</th>
                </tr>
              </thead>
              <tbody>
                {previewGeneracion?.map(({ producto, codigoBarras, formato }, idx) => (
                  <tr
                    key={getProductoId(producto) || idx}
                    className="border-b last:border-0 odd:bg-background even:bg-muted/30"
                  >
                    <td className="px-3 py-1.5 font-mono text-xs font-semibold">{producto.sku || '-'}</td>
                    <td className="max-w-[180px] truncate px-3 py-1.5 text-xs" title={producto.nombre}>{producto.nombre}</td>
                    <td className="px-3 py-1.5 font-mono text-xs tracking-wider text-primary">{codigoBarras}</td>
                    <td className="px-3 py-1.5">
                      {formato ? (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">{formato}</span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); handleConfirmarGeneracion(); }}>
              {`Confirmar y generar ${previewGeneracion?.length ?? 0} códigos`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
