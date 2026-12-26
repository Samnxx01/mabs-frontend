/**
 * Hooks de la factura de proveedor (modal de registro manual/PDF en Proveedores) y del selector de documento de compra
 * (nota de ajuste a documento soporte). Coordinan estado visual, caché y llamadas al service; las reglas puras viven en
 * `utils/compras/facturaProveedor` (prellenado, opciones de referencia, validación previa) y el HTTP en `facturaProveedorService`.
 * EN: Supplier-invoice modal and purchase-document picker hooks.
 */
import { useCallback, useMemo, useState } from 'react';
import { useConsultaCache } from './useConsultaCache';
import { useDebouncedValue } from './useDebouncedValue';
import { CLAVES_COMPRAS, claveFiltros, comprasCacheStore } from '@/app/stores/comprasCacheStore';
import { ErrorCompras, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';
import { descargarPdfFacturaProveedor, listarDocumentosReferencia, registrarFacturaProveedor } from '@/app/services/compras/facturaProveedorService';
import {
  opcionesReferenciaOrden, prellenarDesdeOrden, validarFacturaProveedor,
  type DocumentoCompraVista, type DocumentosReferencia, type FacturaProveedorInput, type TipoReferenciaOrden,
} from '@/app/utils/compras/facturaProveedor';

const VACIO: DocumentosReferencia = { ordenes: [], recepciones: [], facturas: [], facturasVenta: [] };

/**
 * Documentos de referencia (órdenes, recepciones y facturas) con caché por filtros.
 * @param buscar Texto ya estabilizado. @param proveedorNit NIT opcional. @param habilitado Carga diferida.
 */
export function useDocumentosReferenciaCompra(buscar: string, proveedorNit = '', habilitado = true) {
  const clave = `${CLAVES_COMPRAS.documentosReferencia}${claveFiltros({ buscar, proveedorNit })}`;
  const consulta = useConsultaCache(clave, (signal) => listarDocumentosReferencia({ buscar, proveedorNit }, signal), { habilitado, ttlMs: 30_000 });
  return { ...consulta, data: consulta.data ?? VACIO };
}

const hoy = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const formularioVacio = (): FacturaProveedorInput => ({ ordenCompraId: '', referenciaTipo: '', numeroFactura: '', fechaFactura: hoy(), valorTotal: '', cufe: '' });

/**
 * Modal de factura de proveedor: elige el proveedor y su orden (por número de orden, remisión o factura electrónica),
 * prellena referencia/número/total y registra en modo MANUAL o con PDF anexo.
 * @param abierto Si el modal está visible (carga diferida). @param onRegistrada Aviso tras registrar.
 */
export function useFacturaProveedorModal(abierto: boolean, onRegistrada?: (mensaje: string) => void) {
  const [proveedorNit, setProveedorNitEstado] = useState('');
  const [buscar, setBuscar] = useState('');
  const buscarEstable = useDebouncedValue(buscar);
  const { data, cargando, error: errorCarga, recargar } = useDocumentosReferenciaCompra(buscarEstable, proveedorNit, abierto);
  const [form, setForm] = useState<FacturaProveedorInput>(formularioVacio);
  const [modo, setModo] = useState<'MANUAL' | 'PDF'>('MANUAL');
  const [pdf, setPdf] = useState<File | null>(null);
  const [error, setError] = useState<ErrorCompras | null>(null);
  const [guardando, setGuardando] = useState(false);

  /** Cambiar de proveedor descarta la orden elegida (puede no ser suya). */
  const setProveedorNit = useCallback((nit: string) => {
    setProveedorNitEstado(nit); setError(null);
    setForm((actual) => prellenarDesdeOrden({ ...actual, numeroFactura: '', valorTotal: '' }, null));
  }, []);

  const ordenSeleccionada = useMemo(() => data.ordenes.find((o) => o.id === form.ordenCompraId) ?? null, [data.ordenes, form.ordenCompraId]);
  const opcionesReferencia = useMemo(() => opcionesReferenciaOrden(ordenSeleccionada), [ordenSeleccionada]);
  const facturasDeLaOrden = useMemo(() => data.facturas.filter((f) => f.ordenCompraId === form.ordenCompraId), [data.facturas, form.ordenCompraId]);

  const seleccionarOrden = useCallback((orden: DocumentoCompraVista | null) => {
    setError(null);
    setForm((actual) => prellenarDesdeOrden({ ...actual, numeroFactura: '', valorTotal: '' }, orden));
  }, []);
  const cambiar = useCallback((campo: keyof FacturaProveedorInput, valor: string) => {
    setForm((f) => ({ ...f, [campo]: campo === 'referenciaTipo' ? (valor as TipoReferenciaOrden) : valor }));
  }, []);
  const reiniciar = useCallback(() => { setForm(formularioVacio()); setModo('MANUAL'); setPdf(null); setError(null); setBuscar(''); setProveedorNitEstado(''); }, []);

  /** Abre el PDF anexo de una factura en una pestaña nueva. */
  const verPdf = useCallback(async (id: string): Promise<void> => {
    try {
      const blob = await descargarPdfFacturaProveedor(id);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { setError(traducirErrorCompras(e, 'No se pudo abrir el PDF de la factura.')); }
  }, []);

  const guardar = useCallback(async (): Promise<boolean> => {
    const mensaje = validarFacturaProveedor(form, modo, pdf);
    if (mensaje) { setError(new ErrorCompras(mensaje)); return false; }
    setGuardando(true); setError(null);
    try {
      const r = await registrarFacturaProveedor(form, modo === 'PDF' ? pdf : null);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.documentosReferencia);
      onRegistrada?.(`Factura ${r.numero} registrada${r.origen === 'PDF' ? ' con su PDF' : ''}.${r.aviso ? ` Aviso: ${r.aviso}` : ''}`);
      reiniciar();
      return true;
    } catch (e) {
      setError(traducirErrorCompras(e, 'No se pudo registrar la factura del proveedor.'));
      return false;
    } finally { setGuardando(false); }
  }, [form, modo, pdf, onRegistrada, reiniciar]);

  return {
    proveedorNit, setProveedorNit, buscar, setBuscar, ordenes: data.ordenes, facturasDeLaOrden, cargando, errorCarga, recargar,
    form, cambiar, ordenSeleccionada, seleccionarOrden, opcionesReferencia,
    modo, setModo, pdf, setPdf, error, guardando, guardar, reiniciar, verPdf,
  };
}

/**
 * Selector de documento de compra para la nota de ajuste: búsqueda con debounce, grupos distinguidos y elección.
 * Elegir cualquier tipo entrega la `ordenCompraId` que exige la nota; las opciones no seleccionables no se eligen.
 * @param onElegir Recibe la orden de compra resultante y el documento elegido.
 */
export function useSelectorDocumentoCompra(onElegir: (ordenCompraId: string, documento: DocumentoCompraVista | null) => void) {
  const [buscar, setBuscar] = useState('');
  const [elegido, setElegido] = useState<DocumentoCompraVista | null>(null);
  const [abierto, setAbierto] = useState(false);
  const buscarEstable = useDebouncedValue(buscar);
  const { data, cargando, error, recargar } = useDocumentosReferenciaCompra(buscarEstable, '', abierto || !elegido);

  const elegir = useCallback((documento: DocumentoCompraVista) => {
    if (!documento.seleccionable) return;
    setElegido(documento); setAbierto(false); onElegir(documento.ordenCompraId, documento);
  }, [onElegir]);
  const limpiar = useCallback(() => { setElegido(null); setAbierto(true); onElegir('', null); }, [onElegir]);

  return { buscar, setBuscar, data, cargando, error, recargar, elegido, elegir, limpiar, abierto, setAbierto };
}
