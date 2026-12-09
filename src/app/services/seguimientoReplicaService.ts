import { toast } from 'react-toastify';

import { tenantDbService, type CorridaReplica, type SeguimientoReplica } from './tenantDbService';

/**
 * Monitor único de la réplica hijo → padre. Consulta rápido mientras hay una corrida (aunque se cambie
 * de pestaña) y despacio solo si alguien está mirando el panel. Mantiene un toast con el avance.
 */
const TOAST_ID = 'replica-hijo-padre';
const INTERVALO_ACTIVO_MS = 2500;
const INTERVALO_REPOSO_MS = 15000;
const MAX_FALLOS = 5;

export interface VistaSeguimiento {
  datos: SeguimientoReplica | null;
  error: string | null;
}

type Escucha = (vista: VistaSeguimiento) => void;

const escuchas = new Set<Escucha>();
let vista: VistaSeguimiento = { datos: null, error: null };
let temporizador: ReturnType<typeof setTimeout> | null = null;
let corridaSeguida: string | null = null;
let fallos = 0;

/** Porcentaje global: cada conexión pesa lo mismo y avanza según sus colecciones procesadas. */
export function porcentajeDeCorrida(corrida: CorridaReplica): number {
  if (corrida.estado !== 'en_curso') return 100;
  if (!corrida.totalConexiones) return 0;
  const avance = corrida.conexiones.reduce((suma, c) => {
    if (c.estado === 'pendiente') return suma;
    if (c.estado !== 'en_curso') return suma + 1;
    return suma + (c.totalColecciones ? c.procesadas / c.totalColecciones : 0);
  }, 0);
  return Math.floor((avance / corrida.totalConexiones) * 100);
}

export function resumenDeCorrida(corrida: CorridaReplica): string {
  const total = corrida.conexiones.reduce((s, c) => s + (c.totalColecciones ?? 0), 0);
  const hechas = corrida.conexiones.reduce((s, c) => s + c.procesadas, 0);
  const copiados = corrida.conexiones.reduce((s, c) => s + c.documentosCopiados + c.documentosColeccionActual, 0);
  const fallidas = corrida.conexiones.reduce((s, c) => s + c.fallidas, 0);
  return `${hechas}/${total} colecciones · ${copiados} documentos${fallidas ? ` · ${fallidas} con error` : ''}`;
}

function anunciar(corrida: CorridaReplica | null) {
  if (!corrida) return;
  if (corrida.estado === 'en_curso') {
    const texto = `Sincronizando hijo → padre: ${porcentajeDeCorrida(corrida)}% (${resumenDeCorrida(corrida)})`;
    if (corridaSeguida !== corrida.id) {
      corridaSeguida = corrida.id;
      toast.dismiss(TOAST_ID);
      toast.loading(texto, { toastId: TOAST_ID, closeButton: true });
    } else if (toast.isActive(TOAST_ID)) {
      toast.update(TOAST_ID, { render: texto });
    }
    return;
  }
  if (corridaSeguida !== corrida.id) return;
  corridaSeguida = null;
  const tipo = corrida.estado === 'completada' ? 'success' : corrida.estado === 'fallida' ? 'error' : 'warning';
  const texto = corrida.totalConexiones ? `${corrida.mensaje}: ${resumenDeCorrida(corrida)}` : corrida.mensaje;
  const opciones = { type: tipo, isLoading: false, autoClose: 10000, closeButton: true } as const;
  if (toast.isActive(TOAST_ID)) toast.update(TOAST_ID, { render: texto, ...opciones });
  else toast(texto, { toastId: TOAST_ID, ...opciones });
}

function publicar(siguiente: VistaSeguimiento) {
  vista = siguiente;
  escuchas.forEach((escucha) => escucha(vista));
}

function programar() {
  if (temporizador) clearTimeout(temporizador);
  temporizador = null;
  if (!escuchas.size && !corridaSeguida) return;
  temporizador = setTimeout(() => void consultar(), corridaSeguida ? INTERVALO_ACTIVO_MS : INTERVALO_REPOSO_MS);
}

function recibir(datos: SeguimientoReplica) {
  fallos = 0;
  anunciar(datos.actual);
  publicar({ datos, error: null });
}

async function consultar() {
  try {
    recibir((await tenantDbService.obtenerSeguimientoReplica()).data);
  } catch (err: unknown) {
    fallos += 1;
    const error = err instanceof Error ? err.message : 'No se pudo consultar el avance';
    publicar({ ...vista, error });
    if (corridaSeguida && fallos >= MAX_FALLOS) {
      corridaSeguida = null;
      toast.update(TOAST_ID, { render: `Se perdió el seguimiento: ${error}`, type: 'error', isLoading: false, autoClose: 10000 });
    }
  }
  programar();
}

export function suscribirSeguimientoReplica(escucha: Escucha): () => void {
  escuchas.add(escucha);
  escucha(vista);
  void consultar();
  return () => {
    escuchas.delete(escucha);
    programar();
  };
}

/** Lanza la réplica y empieza a seguirla; los errores de inicio se muestran como toast. */
export async function lanzarReplicaAhora(): Promise<void> {
  try {
    const { data } = await tenantDbService.ejecutarReplicaAhora();
    const corrida = data.actual;
    // Una corrida que termina antes de la respuesta también debe anunciar su resultado.
    if (corrida && corrida.estado !== 'en_curso') {
      corridaSeguida = corrida.id;
    }
    recibir(data);
    programar();
  } catch (err: unknown) {
    toast.error(err instanceof Error ? err.message : 'No se pudo iniciar la sincronización');
    await consultar();
  }
}
