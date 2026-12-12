/**
 * @module
 * Filtros, paginacion y consulta de la auditoria de pagos (movido tal cual desde AuditoriaPagosMembresiaDialog).
 * 
 * Capas y carga:
 * - Service: auditoriaPagosMembresiaDialogService#getApi (GET /api/membresia/seguridad/auditoria/pagos).
 * - Cuando llama: al abrir el dialogo, al cambiar pagina o filtros (texto con espera de 350 ms) y por aviso de pagos en tiempo real.
 * - Dependencias: [open, consultar]; consultar depende de [pagina, aplicados]. Entrega datos, cargando, error y filtros.
 * - Limpieza: cancela el temporizador y descarta respuestas obsoletas. Cache: NO EXISTE.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { usePagosMembresiaRealtime } from '@/app/realtime/usePagosMembresiaRealtime';
import { getApi } from '@/app/services/admin/auditoriaPagosMembresiaDialogService';
import { conDetalleConciliacion, type ConciliacionCobro } from '@/app/services/pagos/conciliacionPago';

const POR_PAGINA = 15;

export type Origen = '' | 'PAGOS' | 'CHECK';

export type FilaPago = {
  iud?: string | null;
  _id?: string | null;
  origen: 'PAGOS' | 'CHECK';
  referenciaPersonalizada: string;
  referencia?: string | null;
  transactionId?: string | null;
  estado: string;
  emailCliente?: string;
  monto?: number;
  moneda?: string;
  procesado?: boolean;
  endpoint?: string | null;
  metodoPagoCodigo?: string | null;
  aprobacionManual?: boolean;
  fecha?: string | null;
  conciliacion?: ConciliacionCobro | null;
  detalleConciliacion?: string;
};

export type Respuesta = {
  filas: FilaPago[];
  total: number;
  porEstado: Record<string, number>;
  porOrigen: Record<string, number>;
};

export type Filtros = { q: string; estado: string; origen: Origen; desde: string; hasta: string };
export const FILTROS_VACIOS: Filtros = { q: '', estado: '', origen: '', desde: '', hasta: '' };

export function useAuditoriaPagosMembresia(open: boolean) {
  const [borrador, setBorrador] = useState<Filtros>(FILTROS_VACIOS);
  const [aplicados, setAplicados] = useState<Filtros>(FILTROS_VACIOS);
  const [pagina, setPagina] = useState(1);
  const [data, setData] = useState<Respuesta | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const ultimaConsulta = useRef(0);

  useEffect(() => {
    if (!open || JSON.stringify(borrador) === JSON.stringify(aplicados)) return;
    const timer = window.setTimeout(() => {
      setPagina(1);
      setAplicados({ ...borrador });
    }, borrador.q !== aplicados.q ? 350 : 0);
    return () => window.clearTimeout(timer);
  }, [open, borrador, aplicados]);

  /** Lee la página actual sin marcar `cargando`/`error` al inicio: lo hace el ajuste en render o `consultar`. */
  const leer = useCallback(async (silencioso = false) => {
    const consultaId = ++ultimaConsulta.current;
    try {
      const params = new URLSearchParams({ pagina: String(pagina), limite: String(POR_PAGINA) });
      if (aplicados.q.trim()) params.set('q', aplicados.q.trim());
      if (aplicados.estado) params.set('estado', aplicados.estado);
      if (aplicados.origen) params.set('origen', aplicados.origen);
      if (aplicados.desde) params.set('desde', aplicados.desde);
      if (aplicados.hasta) params.set('hasta', aplicados.hasta);
      const json = await getApi(params);
      if (consultaId !== ultimaConsulta.current) return;
      setData({
        filas: Array.isArray(json?.filas) ? conDetalleConciliacion<FilaPago>(json.filas) : [],
        total: Number(json?.total) || 0,
        porEstado: json?.porEstado || {},
        porOrigen: json?.porOrigen || {},
      });
    } catch (err) {
      if (consultaId !== ultimaConsulta.current) return;
      if (!silencioso) setError(err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo cargar la auditoría.');
    } finally {
      if (consultaId === ultimaConsulta.current) setCargando(false);
    }
  }, [pagina, aplicados]);

  /** Consulta marcando primero la carga (si no es silenciosa) y limpiando el error. */
  const consultar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    setError('');
    await leer(silencioso);
  }, [leer]);

  // Al abrir o cambiar página/filtros (cambia `leer`) se marca la carga durante el render; el efecto solo dispara la lectura.
  useAjustarAlCambiar([open, leer], () => { if (open) { setCargando(true); setError(''); } }, { incluirMontaje: true });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Falso positivo del analizador: la función invocada no escribe estado antes de su primer await (el estado previo lo marca el ajuste en render o el estado inicial); la lectura debe arrancar aquí.
    if (open) void leer();
    return () => { ultimaConsulta.current += 1; };
  }, [open, leer]);

  // Tiempo real: si cambia una auditoría de pago (webhook de Wompi, aprobación manual, nuevo checkout) se refresca en silencio.
  usePagosMembresiaRealtime(() => consultar(true), open);

  const limpiar = () => { setBorrador(FILTROS_VACIOS); setPagina(1); setAplicados(FILTROS_VACIOS); };

  const totalPaginas = Math.max(1, Math.ceil((data?.total || 0) / POR_PAGINA));
  const hayFiltros = JSON.stringify(aplicados) !== JSON.stringify(FILTROS_VACIOS);

  return { borrador, setBorrador, aplicados, setAplicados, pagina, setPagina, data, cargando, error, consultar, limpiar, totalPaginas, hayFiltros };
}
