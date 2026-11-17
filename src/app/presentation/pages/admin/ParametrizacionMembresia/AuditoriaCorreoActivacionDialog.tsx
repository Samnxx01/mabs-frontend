import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, MailCheck, Pencil, RefreshCw, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import { apiFetch } from '@/app/services/api';
import { getSocket } from '@/app/socket/socketService';
import ConfigWebhookBrevoPanel from './ConfigWebhookBrevoPanel';
import { encodePublicIdForPath, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { MEMBERSHIP_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AUDITORIA_CORREO_URL = '/api/membresia/seguridad/auditoria/correo-activacion';
const POR_PAGINA = 10;

type EstadoCorreo = 'ENVIADO' | 'PENDIENTE' | 'ERROR';
type FiltroEstado = '' | EstadoCorreo;

type FilaAuditoria = {
  iud?: string | null;
  _id?: string | null;
  emailActivacionReenvios?: number;
  emailActivacionIntentos?: number;
  emailActivacionFinalizadoAt?: string | null;
  registroCompleto?: boolean;
  referenciaPersonalizada: string;
  emailCliente: string;
  monto?: number;
  moneda?: string;
  fechaActualizacion?: string;
  estadoCorreo: EstadoCorreo;
  emailActivacionEnviadoAt?: string | null;
  emailActivacionError?: string | null;
  emailActivacionOrigen?: string | null;
  emailActivacionEstadoEntrega?: string | null;
  emailActivacionEntregadoAt?: string | null;
  emailActivacionAbiertoAt?: string | null;
  emailActivacionMotivoEntrega?: string | null;
  emailActivacionEventos?: Array<{ evento: string; fecha: string; motivo?: string | null }>;
  membresia?: { fechaActivacion?: string | null; fechaVencimiento?: string | null };
  usuario?: { correo?: string; nombre_cliente?: string; verificado?: boolean };
};

type Respuesta = {
  filas: FilaAuditoria[];
  total: number;
  totales: Record<EstadoCorreo, number>;
};

const ETIQUETA: Record<EstadoCorreo, string> = { ENVIADO: 'Enviado', PENDIENTE: 'Pendiente', ERROR: 'Error' };
const CLASE_ESTADO: Record<EstadoCorreo, string> = {
  ENVIADO: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  PENDIENTE: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  ERROR: 'bg-destructive/15 text-destructive border-destructive/30',
};

// Estado de entrega reportado por el webhook de Brevo; sin él, la fila muestra solo el estado del envío.
const ETIQUETA_ENTREGA: Record<string, string> = {
  ENVIADO: 'Enviado',
  DIFERIDO: 'Diferido',
  ENTREGADO: 'Entregado',
  ABIERTO: 'Abierto',
  REBOTE_SUAVE: 'Rebote temporal',
  REBOTE: 'Rebotado',
  BLOQUEADO: 'Bloqueado',
  INVALIDO: 'Correo inválido',
  SPAM: 'Marcado spam',
  ERROR: 'Error',
};
const CLASE_ENTREGA: Record<string, string> = {
  DIFERIDO: CLASE_ESTADO.PENDIENTE,
  ENTREGADO: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  ABIERTO: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
  REBOTE_SUAVE: CLASE_ESTADO.PENDIENTE,
};
const ESTADOS_ENTREGA_CON_ERROR = ['REBOTE', 'BLOQUEADO', 'INVALIDO', 'SPAM', 'ERROR'];

const ORIGEN: Record<string, string> = {
  LEGADO_VERIFICADO: 'dato anterior (cuenta verificada)',
  LEGADO_PENDIENTE: 'dato anterior (pendiente)',
  VERIFICADO_SIN_ENVIO: 'cuenta verificada antes del envío',
  REGISTRO_COMPLETADO_SIN_ENVIO: 'registro completado antes del envío',
};

const fecha = (valor?: string | null) => {
  const date = valor ? new Date(valor) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString('es-CO', { timeZone: 'America/Bogota' }) : '—';
};

const monto = (fila: FilaAuditoria) => {
  if (typeof fila.monto !== 'number') return '—';
  return `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(fila.monto / 100)} ${fila.moneda || ''}`.trim();
};

type Props = { open: boolean; onClose: () => void };

export default function AuditoriaCorreoActivacionDialog({ open, onClose }: Props) {
  const [filtro, setFiltro] = useState<FiltroEstado>('');
  const [busqueda, setBusqueda] = useState('');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [pagina, setPagina] = useState(1);
  const [data, setData] = useState<Respuesta | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);
  const [reenviando, setReenviando] = useState<string | null>(null);
  const [editando, setEditando] = useState<FilaAuditoria | null>(null);
  const [correoNuevo, setCorreoNuevo] = useState('');
  const [reenviarAlGuardar, setReenviarAlGuardar] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const abrirEdicion = useCallback((fila: FilaAuditoria) => {
    setEditando(fila);
    setCorreoNuevo(fila.usuario?.correo || fila.emailCliente || '');
    setReenviarAlGuardar(true);
  }, []);

  const guardarCorreo = useCallback(async () => {
    const id = editando ? resolveEntityPublicId(editando) : '';
    const correo = correoNuevo.trim().toLowerCase();
    if (!id || guardando) return;
    if (!REGEX_CORREO.test(correo)) { toast.error('Indica un correo electrónico válido.'); return; }
    setGuardando(true);
    try {
      const json = await apiFetch(`${AUDITORIA_CORREO_URL}/${encodePublicIdForPath(id)}/correo`, {
        method: 'PATCH',
        body: { correo, reenviar: reenviarAlGuardar },
      });
      toast.success(json?.msg || 'Correo actualizado.');
      setEditando(null);
      setRecarga((n) => n + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo actualizar el correo.');
    } finally {
      setGuardando(false);
    }
  }, [editando, correoNuevo, reenviarAlGuardar, guardando]);

  const reenviar = useCallback(async (fila: FilaAuditoria) => {
    const id = resolveEntityPublicId(fila);
    if (!id || reenviando) return;
    setReenviando(id);
    try {
      const json = await apiFetch(`${AUDITORIA_CORREO_URL}/${encodePublicIdForPath(id)}/reenviar`, { method: 'POST' });
      toast.success(json?.msg || 'Correo de activación reenviado.');
      setRecarga((n) => n + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo reenviar el correo.');
    } finally {
      setReenviando(null);
    }
  }, [reenviando]);

  useEffect(() => {
    const id = setTimeout(() => { setBusquedaAplicada(busqueda.trim()); setPagina(1); }, 350);
    return () => clearTimeout(id);
  }, [busqueda]);

  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setCargando(true);
    setError('');
    const params = new URLSearchParams({ pagina: String(pagina), limite: String(POR_PAGINA) });
    if (filtro) params.set('estado', filtro);
    if (busquedaAplicada) params.set('q', busquedaAplicada);
    apiFetch(`${AUDITORIA_CORREO_URL}?${params.toString()}`, { method: 'GET' })
      .then((json) => {
        if (!vigente) return;
        setData({
          filas: Array.isArray(json?.filas) ? json.filas : [],
          total: Number(json?.total) || 0,
          totales: { ENVIADO: 0, PENDIENTE: 0, ERROR: 0, ...(json?.totales || {}) },
        });
      })
      .catch((err) => { if (vigente) setError(err instanceof Error ? err.message : 'No se pudo cargar la auditoría.'); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [open, pagina, filtro, busquedaAplicada, recarga]);

  // Traza en tiempo real: el backend avisa por socket cuando Brevo reporta un evento de entrega y se recarga en silencio.
  useEffect(() => {
    if (!open) return undefined;
    const alEvento = (): void => setRecarga((n) => n + 1);
    let detach: (() => void) | undefined;
    const tick = (): void => {
      const s = getSocket();
      if (s && !detach) {
        s.on('correo-activacion-actualizado', alEvento);
        detach = () => { s.off('correo-activacion-actualizado', alEvento); detach = undefined; };
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => { window.clearInterval(id); detach?.(); };
  }, [open]);

  const cambiarFiltro = useCallback((valor: FiltroEstado) => { setFiltro(valor); setPagina(1); }, []);
  const totalPaginas = Math.max(1, Math.ceil((data?.total || 0) / POR_PAGINA));
  const totales = data?.totales;
  const resumen: Array<{ valor: FiltroEstado; texto: string; cantidad?: number }> = [
    { valor: '', texto: 'Todos', cantidad: totales ? totales.ENVIADO + totales.PENDIENTE + totales.ERROR : undefined },
    { valor: 'ENVIADO', texto: 'Enviados', cantidad: totales?.ENVIADO },
    { valor: 'PENDIENTE', texto: 'Pendientes', cantidad: totales?.PENDIENTE },
    { valor: 'ERROR', texto: 'Con error', cantidad: totales?.ERROR },
  ];

  return (
    <Dialog open={open} onOpenChange={(abierto) => { if (!abierto) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><MailCheck className="h-5 w-5" />Auditoría de correos de activación</DialogTitle>
          <DialogDescription>
            Pagos aprobados con membresía activa y el estado del correo «Tu membresía fue activada».
          </DialogDescription>
        </DialogHeader>

        <ConfigWebhookBrevoPanel open={open} />

        <div className="flex flex-wrap items-center gap-2">
          {resumen.map(({ valor, texto, cantidad }) => (
            <button
              key={texto}
              type="button"
              onClick={() => cambiarFiltro(valor)}
              aria-pressed={filtro === valor}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${filtro === valor ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted/40 hover:bg-muted'}`}
            >
              {texto}{cantidad !== undefined ? ` · ${cantidad}` : ''}
            </button>
          ))}
          <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
            <Input
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar por correo o referencia"
              aria-label="Buscar por correo o referencia"
              className="h-9 sm:w-64"
            />
            <GovernedButton
              actionId={MEMBERSHIP_ACTION_IDS.OPEN_EMAIL_AUDIT}
              type="button"
              variant="outline"
              size="icon"
              aria-label="Actualizar"
              title="Actualizar"
              onClick={() => setRecarga((n) => n + 1)}
            >
              <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
            </GovernedButton>
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">{error}</p>
        ) : !data ? (
          <p role="status" className="flex items-center gap-2 py-6 text-sm"><Loader2 className="h-4 w-4 animate-spin" />Cargando auditoría...</p>
        ) : data.filas.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No hay registros para el filtro seleccionado.</p>
        ) : (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <caption className="sr-only">Auditoría de correos de activación de membresía</caption>
              <thead className="bg-muted/30 text-left">
                <tr>
                  {['Usuario', 'Referencia', 'Monto', 'Membresía activada', 'Correo', 'Detalle', 'Acción'].map((titulo) => (
                    <th key={titulo} scope="col" className="px-3 py-2 font-medium">{titulo}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.filas.map((fila) => (
                  <tr key={resolveEntityPublicId(fila) || fila.referenciaPersonalizada} className="border-t align-top">
                    <td className="px-3 py-2">
                      <div className="font-medium">{fila.usuario?.nombre_cliente || fila.usuario?.correo || fila.emailCliente}</div>
                      <div className="text-xs text-muted-foreground">{fila.usuario?.correo || fila.emailCliente}</div>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs break-all">{fila.referenciaPersonalizada}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{monto(fila)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{fecha(fila.membresia?.fechaActivacion)}</td>
                    <td className="px-3 py-2">
                      {(() => {
                        const entrega = fila.emailActivacionEstadoEntrega || '';
                        const conError = fila.estadoCorreo === 'ERROR' && ESTADOS_ENTREGA_CON_ERROR.includes(entrega);
                        const texto = entrega && ETIQUETA_ENTREGA[entrega] ? ETIQUETA_ENTREGA[entrega] : ETIQUETA[fila.estadoCorreo];
                        const clase = conError ? CLASE_ESTADO.ERROR : (CLASE_ENTREGA[entrega] || CLASE_ESTADO[fila.estadoCorreo]);
                        return <Badge variant="outline" className={clase}>{texto}</Badge>;
                      })()}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {fila.estadoCorreo === 'ENVIADO' && <div>Enviado: {fecha(fila.emailActivacionEnviadoAt)}</div>}
                      {fila.emailActivacionEntregadoAt && <div>Entregado: {fecha(fila.emailActivacionEntregadoAt)}</div>}
                      {fila.emailActivacionAbiertoAt && <div>Abierto: {fecha(fila.emailActivacionAbiertoAt)}</div>}
                      {fila.emailActivacionMotivoEntrega && <div className="text-destructive break-words">{fila.emailActivacionMotivoEntrega}</div>}
                      {fila.estadoCorreo === 'ERROR' && <div className="text-destructive break-words">{fila.emailActivacionError}</div>}
                      {fila.estadoCorreo === 'PENDIENTE' && <div>Sin envío registrado</div>}
                      {fila.emailActivacionOrigen && <div>Origen: {ORIGEN[fila.emailActivacionOrigen] || fila.emailActivacionOrigen}</div>}
                      {Number(fila.emailActivacionReenvios) > 0 && <div>Reenvíos manuales: {fila.emailActivacionReenvios}</div>}
                      {Number(fila.emailActivacionIntentos) > 0 && <div>Envíos automáticos: {fila.emailActivacionIntentos}</div>}
                      {fila.registroCompleto
                        ? <div>Registro completado: se dejó de enviar</div>
                        : fila.estadoCorreo === 'ENVIADO' && <div>Se recuerda cada 24 h hasta completar el registro</div>}
                    </td>
                    <td className="px-3 py-2">
                      {fila.registroCompleto ? (
                        <span className="text-xs text-muted-foreground">Registro completado</span>
                      ) : (
                        <div className="flex flex-col gap-1.5">
                          <GovernedButton
                            actionId={MEMBERSHIP_ACTION_IDS.RESEND_EMAIL_AUDIT}
                            type="button"
                            size="sm"
                            variant="outline"
                            className="gap-1.5 whitespace-nowrap"
                            disabled={reenviando !== null}
                            onClick={() => void reenviar(fila)}
                          >
                            {reenviando === resolveEntityPublicId(fila)
                              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              : <Send className="h-3.5 w-3.5" />}
                            Reenviar correo
                          </GovernedButton>
                          <GovernedButton
                            actionId={MEMBERSHIP_ACTION_IDS.EDIT_EMAIL_AUDIT}
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="gap-1.5 whitespace-nowrap"
                            onClick={() => abrirEdicion(fila)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Editar correo
                          </GovernedButton>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <DialogFooter className="items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <GovernedButton
              actionId={MEMBERSHIP_ACTION_IDS.OPEN_EMAIL_AUDIT}
              type="button" variant="outline" size="icon" aria-label="Página anterior"
              disabled={pagina <= 1 || cargando} onClick={() => setPagina((p) => Math.max(1, p - 1))}
            ><ChevronLeft className="h-4 w-4" /></GovernedButton>
            <span>Página {pagina} de {totalPaginas} · {data?.total ?? 0} registros</span>
            <GovernedButton
              actionId={MEMBERSHIP_ACTION_IDS.OPEN_EMAIL_AUDIT}
              type="button" variant="outline" size="icon" aria-label="Página siguiente"
              disabled={pagina >= totalPaginas || cargando} onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
            ><ChevronRight className="h-4 w-4" /></GovernedButton>
          </div>
          <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.CLOSE_EMAIL_AUDIT} type="button" variant="outline" onClick={onClose}>Cerrar</GovernedButton>
        </DialogFooter>
      </DialogContent>

      <Dialog open={editando !== null} onOpenChange={(abierto) => { if (!abierto && !guardando) setEditando(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Pencil className="h-4 w-4" />Editar correo del destinatario</DialogTitle>
            <DialogDescription>
              Corrige la dirección si el usuario la escribió mal. Solo es posible mientras el usuario no haya completado su registro.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm font-medium" htmlFor="auditoria-correo-nuevo">Correo electrónico</label>
            <Input
              id="auditoria-correo-nuevo"
              type="email"
              value={correoNuevo}
              onChange={(event) => setCorreoNuevo(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void guardarCorreo(); }}
              autoComplete="off"
              disabled={guardando}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={reenviarAlGuardar}
                onChange={(event) => setReenviarAlGuardar(event.target.checked)}
                disabled={guardando}
              />
              Reenviar el correo de activación a la nueva dirección
            </label>
          </div>
          <DialogFooter>
            <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.CLOSE_EMAIL_AUDIT} type="button" variant="outline" disabled={guardando} onClick={() => setEditando(null)}>
              Cancelar
            </GovernedButton>
            <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.EDIT_EMAIL_AUDIT} type="button" disabled={guardando} onClick={() => void guardarCorreo()}>
              {guardando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar
            </GovernedButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
