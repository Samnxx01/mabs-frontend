import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { suscribirErrorApiReportable, type ErrorApiReportable } from "@/app/services/reporteErrorBus";
import { consultarSeguimientoReporte, enviarReporteError, type EstadoReporteError, type RadicadoReporteError, type SeguimientoReporteError } from "@/app/services/reporteErrorService";

/** Estado y efectos de ReporteErrorModal; conserva orden, consultas y mensajes de la vista original. */
const VENTANA_DEDUPLICACION_MS = 10_000;

type Severidad = 'BAJA' | 'MEDIA' | 'ALTA';

const ETIQUETA_ESTADO: Record<EstadoReporteError, string> = {
  NUEVO: 'Recibido',
  EN_REVISION: 'En revisión',
  RESUELTO: 'Resuelto',
};

/** Modelo consumido por la vista; no renderiza JSX ni cambia reglas del dominio. */
export function useReporteErrorModal() {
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
  return { error, descripcion, setDescripcion, severidad, setSeveridad, enviando, radicado, seguimiento, consultando, cerrar, enviar, copiarRadicado, consultarEstado, componente, estadoVigente };
}

export { VENTANA_DEDUPLICACION_MS, ETIQUETA_ESTADO };
export type { Severidad };
