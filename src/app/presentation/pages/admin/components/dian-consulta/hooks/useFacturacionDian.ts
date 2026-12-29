/**
 * Facturación propia en «Consultar desde XML»: filtro Ventas/Compras/Todas, búsqueda con debounce de 300 ms, paginación
 * (Anterior/Siguiente, 10, 20 o 50 por página; cada página reemplaza a la anterior), consulta de estado por CUFE y descarga
 * de ZIP/XML conservados. No hace falta bajar el XML del portal DIAN.
 * Cancela la petición anterior al cambiar filtro o búsqueda y descarta respuestas obsoletas.
 * Tiempo real: `dianTransmision` (estado de una transmisión confirmado) recarga la primera página si la factura está
 * en la lista visible o si el socket se reconectó.
 * EN: Own invoices list for the "query from XML" tab.
 *
 * Services (services/dianService.ts): listarFacturacionDian (al montar y al cambiar filtro/búsqueda/página),
 * consultarCufe (por acción) y descargarArchivoFacturaDian (por acción).
 */
import { useCallback, useEffect, useState } from 'react';
import {
  consultarCufe, consultarEstadoZip, descargarArchivoFacturaDian, listarFacturacionDian, type DianConsultaXmlResponse, type FacturaDianListado,
} from '@/app/services/dianService';
import {
  consultaFactura, parametrosFacturas, resultadoDesdeZip, type FiltroTipoFactura, type OrigenConsulta, type TamanoPaginaFacturas,
} from '@/app/utils/dian/flujosConsultaDian';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

const DEBOUNCE_MS = 300;

/**
 * @param onResultado Recibe el resultado de la consulta por CUFE (se pinta con el mismo bloque que la consulta por XML).
 * @param onError Recibe los errores de consulta o descarga.
 */
export function useFacturacionDian(onResultado: (r: DianConsultaXmlResponse, origen: OrigenConsulta) => void, onError: (mensaje: string) => void) {
  const [tipo, setTipo] = useState<FiltroTipoFactura>('SALE');
  const [busqueda, setBusqueda] = useState('');
  const [page, setPage] = useState(1);
  const [limite, setLimite] = useState<TamanoPaginaFacturas>(10);
  const [facturas, setFacturas] = useState<FacturaDianListado[]>([]);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorLista, setErrorLista] = useState('');
  const [ocupadoId, setOcupadoId] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);

  // Una transmisión cambió de estado: se recarga la página actual si la factura está visible (o tras reconectar).
  useEventoRealtime('dianTransmision', ({ id, reconexion }) => {
    if (!reconexion && !facturas.some((f) => f.iud === id)) return;
    setRecarga((n) => n + 1);
  });

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setCargando(true); setErrorLista('');
      listarFacturacionDian(parametrosFacturas({ busqueda, tipo, page, limite }), controller.signal).then((res) => {
        if (controller.signal.aborted) return;
        const filas = Array.isArray(res?.data) ? res.data : [];
        // Página vacía después de la primera (p. ej. se quitaron facturas): vuelve a la anterior.
        if (!filas.length && page > 1) { setPage((p) => Math.max(1, p - 1)); return; }
        setFacturas(filas);
        setHayMas(Boolean(res?.hayMas));
      }).catch((err: unknown) => {
        if (!controller.signal.aborted) setErrorLista((err as Error)?.message || 'Error cargando la facturación');
      }).finally(() => { if (!controller.signal.aborted) setCargando(false); });
    }, page === 1 ? DEBOUNCE_MS : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [busqueda, tipo, page, limite, recarga]);

  /** Un filtro nuevo vuelve a la página 1. */
  const cambiarTipo = useCallback((valor: FiltroTipoFactura) => { setTipo(valor); setPage(1); }, []);
  const cambiarBusqueda = useCallback((valor: string) => { setBusqueda(valor); setPage(1); }, []);
  const cambiarLimite = useCallback((valor: TamanoPaginaFacturas) => { setLimite(valor); setPage(1); }, []);
  const paginaSiguiente = useCallback(() => { if (hayMas && !cargando) setPage((p) => p + 1); }, [hayMas, cargando]);
  const paginaAnterior = useCallback(() => { if (page > 1 && !cargando) setPage((p) => p - 1); }, [page, cargando]);

  /** Consulta el estado en la DIAN: por ZipKey si hubo envío asíncrono (set de pruebas), si no por CUFE. */
  const consultar = useCallback(async (f: FacturaDianListado) => {
    const via = consultaFactura(f);
    if (via === 'SIN_ENVIAR') { onError('La factura no se ha enviado a la DIAN: no existe allí todavía.'); return; }
    setOcupadoId(f.iud);
    try {
      const zipKey = f.transmission?.responseMetadata?.zipKey;
      if (via === 'ZIP' && zipKey) {
        onResultado(resultadoDesdeZip(f.cufe ?? '', await consultarEstadoZip(zipKey)), { via: 'ZIP', numero: f.invoiceNumber });
        setRecarga((n) => n + 1); // el estado SENT pudo pasar a ACCEPTED/REJECTED
        return;
      }
      const r = await consultarCufe(f.cufe ?? '');
      onResultado({ ok: r.ok, cufe: f.cufe ?? '', data: r.data }, { via: 'CUFE', numero: f.invoiceNumber });
    } catch (err: unknown) {
      onError((err as Error)?.message || 'Error consultando la DIAN');
    } finally { setOcupadoId(null); }
  }, [onResultado, onError]);

  /** Descarga el ZIP o XML conservado con el transporte autenticado y libera la URL temporal. */
  const descargar = useCallback(async (f: FacturaDianListado, formato: 'xml' | 'zip') => {
    setOcupadoId(f.iud);
    try {
      const blob = await descargarArchivoFacturaDian(f.iud, formato);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = (f.invoiceNumber || 'factura').replace(/[^a-zA-Z0-9_-]/g, '_') + '.' + formato;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: unknown) {
      onError((err as Error)?.message || 'Error descargando el archivo');
    } finally { setOcupadoId(null); }
  }, [onError]);

  return {
    tipo, cambiarTipo, busqueda, cambiarBusqueda, facturas, hayMas, cargando, errorLista, ocupadoId, consultar, descargar,
    page, limite, cambiarLimite, paginaSiguiente, paginaAnterior,
  };
}
