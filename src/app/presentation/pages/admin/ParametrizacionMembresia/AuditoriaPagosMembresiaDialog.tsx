import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, Loader2, RefreshCw } from 'lucide-react';
import { apiFetch } from '@/app/services/api';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { MEMBERSHIP_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { usePagosMembresiaRealtime } from '@/app/realtime/usePagosMembresiaRealtime';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

const AUDITORIA_PAGOS_URL = '/api/membresia/seguridad/auditoria/pagos';
const POR_PAGINA = 15;

type Origen = '' | 'PAGOS' | 'CHECK';

type FilaPago = {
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
};

type Respuesta = {
  filas: FilaPago[];
  total: number;
  porEstado: Record<string, number>;
  porOrigen: Record<string, number>;
};

type Filtros = { q: string; estado: string; origen: Origen; desde: string; hasta: string };
const FILTROS_VACIOS: Filtros = { q: '', estado: '', origen: '', desde: '', hasta: '' };

const ESTADOS = ['CREATED', 'PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'INVALID_TRANSACTION', 'ERROR_CREACION', 'ERROR'];
const ETIQUETA_ESTADO: Record<string, string> = {
  CREATED: 'Creado', PENDING: 'Pendiente', APPROVED: 'Aprobado', DECLINED: 'Rechazado', VOIDED: 'Anulado',
  INVALID_TRANSACTION: 'Transacción inválida', ERROR_CREACION: 'Error al crear', ERROR: 'Error',
};
const CLASE_ESTADO: Record<string, string> = {
  APPROVED: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  PENDING: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  CREATED: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
};
const CLASE_ESTADO_NEGATIVO = 'bg-destructive/15 text-destructive border-destructive/30';

const fecha = (valor?: string | null) => {
  const date = valor ? new Date(valor) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString('es-CO', { timeZone: 'America/Bogota' }) : '—';
};
const monto = (fila: FilaPago) => (typeof fila.monto === 'number'
  ? `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(fila.monto / 100)} ${fila.moneda || ''}`.trim()
  : '—');

const selectClase = 'h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring';

type Props = { open: boolean; onClose: () => void };

/** Auditoría unificada de pagos de membresía: auditoriapagos (pagos) y auditoriapagoscheck (checkout). */
export default function AuditoriaPagosMembresiaDialog({ open, onClose }: Props) {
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

  const consultar = useCallback(async (silencioso = false) => {
    const consultaId = ++ultimaConsulta.current;
    if (!silencioso) setCargando(true);
    setError('');
    try {
      const params = new URLSearchParams({ pagina: String(pagina), limite: String(POR_PAGINA) });
      if (aplicados.q.trim()) params.set('q', aplicados.q.trim());
      if (aplicados.estado) params.set('estado', aplicados.estado);
      if (aplicados.origen) params.set('origen', aplicados.origen);
      if (aplicados.desde) params.set('desde', aplicados.desde);
      if (aplicados.hasta) params.set('hasta', aplicados.hasta);
      const json = await apiFetch(`${AUDITORIA_PAGOS_URL}?${params.toString()}`, { method: 'GET' });
      if (consultaId !== ultimaConsulta.current) return;
      setData({
        filas: Array.isArray(json?.filas) ? json.filas : [],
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

  useEffect(() => {
    if (open) void consultar();
    return () => { ultimaConsulta.current += 1; };
  }, [open, consultar]);

  // Tiempo real: si cambia una auditoría de pago (webhook de Wompi, aprobación manual, nuevo checkout) se refresca en silencio.
  usePagosMembresiaRealtime(() => consultar(true), open);

  const limpiar = () => { setBorrador(FILTROS_VACIOS); setPagina(1); setAplicados(FILTROS_VACIOS); };

  const totalPaginas = Math.max(1, Math.ceil((data?.total || 0) / POR_PAGINA));
  const hayFiltros = JSON.stringify(aplicados) !== JSON.stringify(FILTROS_VACIOS);

  return (
    <Dialog open={open} onOpenChange={(abierto) => { if (!abierto) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5" />Auditoría de pagos de membresía</DialogTitle>
          <DialogDescription>
            Pagos (auditoriapagos) y checkouts (auditoriapagoscheck) de membresía, con su estado y si ya fueron procesados.
          </DialogDescription>
        </DialogHeader>

        <div
          className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6"
        >
          <Input
            className="sm:col-span-2 lg:col-span-2"
            placeholder="Referencia, transacción o correo"
            aria-label="Buscar por referencia, transacción o correo"
            value={borrador.q}
            onChange={(event) => setBorrador((prev) => ({ ...prev, q: event.target.value }))}
          />
          <select
            className={selectClase}
            aria-label="Origen"
            value={borrador.origen}
            onChange={(event) => setBorrador((prev) => ({ ...prev, origen: event.target.value as Origen }))}
          >
            <option value="">Pagos y checkouts</option>
            <option value="PAGOS">Solo pagos</option>
            <option value="CHECK">Solo checkouts</option>
          </select>
          <select
            className={selectClase}
            aria-label="Estado"
            value={borrador.estado}
            onChange={(event) => setBorrador((prev) => ({ ...prev, estado: event.target.value }))}
          >
            <option value="">Todos los estados</option>
            {ESTADOS.map((estado) => <option key={estado} value={estado}>{ETIQUETA_ESTADO[estado] || estado}</option>)}
          </select>
          <Input type="date" aria-label="Desde" value={borrador.desde} onChange={(event) => setBorrador((prev) => ({ ...prev, desde: event.target.value }))} />
          <Input type="date" aria-label="Hasta" value={borrador.hasta} onChange={(event) => setBorrador((prev) => ({ ...prev, hasta: event.target.value }))} />
          <div className="flex items-center justify-between gap-2 sm:col-span-2 lg:col-span-6">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {data ? `${data.total} registro(s) encontrados` : '—'}
              {data && (data.porOrigen.PAGOS || data.porOrigen.CHECK) ? ` · ${data.porOrigen.PAGOS || 0} pagos · ${data.porOrigen.CHECK || 0} checkouts` : ''}
            </p>
            <div className="flex items-center gap-2">
              <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.OPEN_PAYMENT_AUDIT} type="button" variant="outline" size="sm" onClick={limpiar} disabled={!hayFiltros && JSON.stringify(borrador) === JSON.stringify(FILTROS_VACIOS)}>
                Limpiar
              </GovernedButton>
              <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.OPEN_PAYMENT_AUDIT} type="button" variant="outline" size="icon" aria-label="Actualizar" title="Actualizar" onClick={() => void consultar()}>
                <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
              </GovernedButton>
            </div>
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">{error}</p>
        ) : !data ? (
          <p role="status" className="flex items-center gap-2 py-6 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Cargando auditoría...</p>
        ) : data.filas.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No hay auditorías para los filtros seleccionados.</p>
        ) : (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <caption className="sr-only">Auditoría de pagos de membresía</caption>
              <thead className="bg-muted/30 text-left">
                <tr>
                  {['Fecha', 'Origen', 'Referencia personalizada', 'Transacción', 'Cliente', 'Estado', 'Procesado', 'Monto'].map((titulo) => (
                    <th key={titulo} scope="col" className={`px-3 py-2 font-medium ${titulo === 'Monto' ? 'text-right' : ''}`}>{titulo}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.filas.map((fila) => (
                  <tr key={`${fila.origen}-${resolveEntityPublicId(fila) || fila.referenciaPersonalizada}`} className="border-t align-top">
                    <td className="px-3 py-2 whitespace-nowrap">{fecha(fila.fecha)}</td>
                    <td className="px-3 py-2">
                      <Badge variant="outline" title={fila.origen === 'PAGOS' ? 'auditoriapagos' : 'auditoriapagoscheck'}>
                        {fila.origen === 'PAGOS' ? 'Pago' : 'Checkout'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs break-all">
                      {fila.referenciaPersonalizada}
                      {fila.aprobacionManual && <div className="font-sans text-muted-foreground">Aprobación manual</div>}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs break-all">{fila.transactionId || '—'}</td>
                    <td className="px-3 py-2 break-all">{fila.emailCliente || '—'}</td>
                    <td className="px-3 py-2">
                      <Badge variant="outline" className={CLASE_ESTADO[fila.estado] || CLASE_ESTADO_NEGATIVO}>
                        {ETIQUETA_ESTADO[fila.estado] || fila.estado}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">{fila.procesado ? 'Sí' : 'No'}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">{monto(fila)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <DialogFooter className="items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.OPEN_PAYMENT_AUDIT} type="button" variant="outline" size="icon" aria-label="Página anterior" disabled={pagina <= 1 || cargando} onClick={() => setPagina((p) => Math.max(1, p - 1))}>
              <ChevronLeft className="h-4 w-4" />
            </GovernedButton>
            <span>Página {pagina} de {totalPaginas}</span>
            <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.OPEN_PAYMENT_AUDIT} type="button" variant="outline" size="icon" aria-label="Página siguiente" disabled={pagina >= totalPaginas || cargando} onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}>
              <ChevronRight className="h-4 w-4" />
            </GovernedButton>
          </div>
          <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.CLOSE_PAYMENT_AUDIT} type="button" variant="outline" onClick={onClose}>Cerrar</GovernedButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
