import Precarga from '@/app/presentation/components/common/Precarga';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  suscribirErrorApiReportable,
  type ErrorApiReportable,
} from '@/app/services/reporteErrorBus';
import {
  consultarSeguimientoReporte,
  enviarReporteError,
  type EstadoReporteError,
  type RadicadoReporteError,
  type SeguimientoReporteError,
} from '@/app/services/reporteErrorService';

/** Ventana (ms) en la que un mismo endpoint+status no vuelve a abrir el modal. */
const VENTANA_DEDUPLICACION_MS = 10_000;

type Severidad = 'BAJA' | 'MEDIA' | 'ALTA';

/** Texto que ve el usuario para cada estado de su reporte. */
const ETIQUETA_ESTADO: Record<EstadoReporteError, string> = {
  NUEVO: 'Recibido',
  EN_REVISION: 'En revisión',
  RESUELTO: 'Resuelto',
};

/**
 * Modal global de reporte de errores. Se monta una sola vez en App.
 * - 500 (y demás 5xx de la aplicación): abre el modal automáticamente. Los fallos de CONEXIÓN (502/503/504 o sin
 *   respuesta) no llegan aquí: no son un error que el usuario deba describir.
 * - 409: muestra un aviso con el botón "Reportar" que abre el modal.
 * Muestra el componente afectado (módulo/ruta/endpoint) y pide al usuario describir qué hacía. Al enviar, el
 * sistema entrega un RADICADO y una FIRMA para hacerle seguimiento, y el usuario puede consultar su estado.
 * EN: Global error report modal; on submit it shows the ticket number and signature for follow-up.
 */
export default function ReporteErrorModal(): React.ReactElement {
  const [error, setError] = useState<ErrorApiReportable | null>(null);
  const [descripcion, setDescripcion] = useState('');
  const [severidad, setSeveridad] = useState<Severidad>('MEDIA');
  const [enviando, setEnviando] = useState(false);
  const [radicado, setRadicado] = useState<RadicadoReporteError | null>(null);
  const [seguimiento, setSeguimiento] = useState<SeguimientoReporteError | null>(null);
  const [consultando, setConsultando] = useState(false);
  const ultimos = useRef<Map<string, number>>(new Map());

  const reiniciarRadicado = () => { setRadicado(null); setSeguimiento(null); };

  const abrir = useCallback((e: ErrorApiReportable) => {
    setDescripcion('');
    setRadicado(null);
    setSeguimiento(null);
    setSeveridad(e.status >= 500 ? 'ALTA' : 'MEDIA');
    setError(e);
  }, []);

  useEffect(() => suscribirErrorApiReportable((e) => {
    const clave = `${e.metodo}|${e.endpoint}|${e.status}`;
    const ahora = Date.now();
    const previo = ultimos.current.get(clave) ?? 0;
    if (ahora - previo < VENTANA_DEDUPLICACION_MS) return;
    ultimos.current.set(clave, ahora);

    if (e.status >= 500) {
      // No apila modales: si ya hay uno abierto, se conserva el primero.
      setError((actual) => {
        if (actual) return actual;
        setDescripcion('');
        setRadicado(null);
        setSeguimiento(null);
        setSeveridad('ALTA');
        return e;
      });
      return;
    }
    toast.warning(e.mensajeServidor || 'La operación no pudo completarse (conflicto).', {
      action: { label: 'Reportar', onClick: () => abrir(e) },
    });
  }), [abrir]);

  const cerrar = () => {
    if (enviando) return;
    setError(null);
    reiniciarRadicado();
  };

  const enviar = async () => {
    if (!error || !descripcion.trim()) return;
    setEnviando(true);
    try {
      const emitido = await enviarReporteError({
        descripcionUsuario: descripcion.trim(),
        severidad,
        modulo: error.modulo,
        ruta: error.ruta,
        endpoint: error.endpoint,
        metodo: error.metodo,
        status: error.status,
        mensajeServidor: error.mensajeServidor,
        requestId: error.requestId,
      });
      // El modal NO se cierra: muestra el radicado para que el usuario lo conserve y pueda hacer seguimiento.
      setRadicado(emitido);
      toast.success(`Reporte radicado: ${emitido.radicado}`);
    } catch (errorEnvio) {
      toast.error(errorEnvio instanceof Error ? errorEnvio.message : 'No se pudo enviar el reporte. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  const copiarRadicado = async () => {
    if (!radicado) return;
    const texto = `${radicado.radicado} — firma ${radicado.firma}`;
    try {
      await navigator.clipboard.writeText(texto);
      toast.success('Radicado copiado.');
    } catch {
      toast.error('No se pudo copiar. Anota el radicado manualmente.');
    }
  };

  const consultarEstado = async () => {
    if (!radicado) return;
    setConsultando(true);
    try {
      setSeguimiento(await consultarSeguimientoReporte(radicado.radicado));
    } catch {
      toast.error('No se pudo consultar el estado ahora. Intenta de nuevo en un momento.');
    } finally {
      setConsultando(false);
    }
  };

  const componente = error ? (error.modulo || error.ruta || 'Pantalla actual') : '';
  const estadoVigente = seguimiento?.estado ?? radicado?.estado;

  return (
    <Dialog open={Boolean(error)} onOpenChange={(abierto) => { if (!abierto) cerrar(); }}>
      <DialogContent className="max-w-lg" data-testid="reporte-error-modal">
        {radicado ? (
          <>
            <DialogHeader>
              <DialogTitle>Reporte radicado</DialogTitle>
              <DialogDescription>
                Guarda este número: con él puedes hacerle seguimiento a tu reporte.
              </DialogDescription>
            </DialogHeader>

            <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-2 rounded-md border bg-muted/40 p-3 text-sm" data-testid="reporte-error-radicado">
              <dt className="font-medium">Radicado</dt>
              <dd className="break-all font-mono text-base font-semibold">{radicado.radicado}</dd>
              <dt className="font-medium">Firma</dt>
              <dd className="break-all font-mono text-xs">{radicado.firma}</dd>
              <dt className="font-medium">Estado</dt>
              <dd>{estadoVigente ? ETIQUETA_ESTADO[estadoVigente] : '—'}</dd>
              {seguimiento?.actualizadoEn && (
                <>
                  <dt className="font-medium">Actualizado</dt>
                  <dd>{new Date(seguimiento.actualizadoEn).toLocaleString()}</dd>
                </>
              )}
            </dl>

            <DialogFooter>
              <Button variant="outline" onClick={copiarRadicado}>Copiar radicado</Button>
              <Button variant="outline" onClick={consultarEstado} disabled={consultando}>
                {consultando ? <Precarga variante="linea" mensaje="Consultando" /> : 'Consultar estado'}
              </Button>
              <Button onClick={cerrar}>Cerrar</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Algo salió mal</DialogTitle>
              <DialogDescription>
                Ayúdanos a corregirlo: cuéntanos qué estabas haciendo cuando ocurrió.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 rounded-md border bg-muted/40 p-3 text-sm">
                <dt className="font-medium">Componente afectado</dt>
                <dd className="break-all">{componente}</dd>
                <dt className="font-medium">Ruta</dt>
                <dd className="break-all">{error.ruta || '—'}</dd>
                {/* En fallos del servidor (5xx) la causa solo se ve en la central de reportes. */}
                {error.status < 500 && (
                  <>
                    <dt className="font-medium">Servicio {error.ambitoApi === 'PUBLICA' ? 'publico' : error.ambitoApi === 'PRIVADA' ? 'privado' : ''}</dt>
                    <dd className="break-all">{error.metodo} {error.endpoint} ({error.status})</dd>
                    {error.mensajeServidor && (<><dt className="font-medium">Detalle</dt><dd className="break-words">{error.mensajeServidor}</dd></>)}
                  </>
                )}
                {error.requestId && (<><dt className="font-medium">Referencia</dt><dd className="break-all font-mono text-xs">{error.requestId}</dd></>)}
              </dl>
            )}

            <div className="space-y-2">
              <label htmlFor="reporte-error-descripcion" className="text-sm font-medium">¿Qué estabas haciendo?</label>
              <Textarea
                id="reporte-error-descripcion"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                maxLength={2000}
                rows={4}
                placeholder="Ej.: Estaba guardando los permisos de un rol y apareció el error."
                disabled={enviando}
              />
              <div className="flex items-center gap-2 text-sm">
                <label htmlFor="reporte-error-severidad" className="font-medium">Severidad</label>
                <select
                  id="reporte-error-severidad"
                  className="rounded-md border bg-background px-2 py-1"
                  value={severidad}
                  onChange={(e) => setSeveridad(e.target.value as Severidad)}
                  disabled={enviando}
                >
                  <option value="BAJA">Baja</option>
                  <option value="MEDIA">Media</option>
                  <option value="ALTA">Alta</option>
                </select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={cerrar} disabled={enviando}>Cerrar</Button>
              <Button onClick={enviar} disabled={enviando || !descripcion.trim()}>
                {enviando ? 'Enviando…' : 'Enviar reporte'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
