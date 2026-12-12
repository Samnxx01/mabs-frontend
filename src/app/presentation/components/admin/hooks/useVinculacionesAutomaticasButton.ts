import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { esUsuarioDios } from '@/app/utils/esDios';
import { getSocket } from '@/app/socket/socketService';
import { SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';
import vinculacionesAutomaticasService, { VINCULACION_AUTOMATICA_EVENTO, type VinculacionAutomatica } from '@/app/services/vinculacionesAutomaticasService';
import { MAXIMO_EN_LISTA, AVISO_MS, leerVisto, guardarVisto, leerDescartadas, guardarDescartadas } from './vinculacionesAutomaticasButtonTipos';

/**
 * Estado, efectos y acciones de VinculacionesAutomaticasButton. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useVinculacionesAutomaticasButton() {
  const { user } = useAuth();

  const esDios = esUsuarioDios(user);


  const [abierto, setAbierto] = useState(false);

  const [cargando, setCargando] = useState(false);

  const [filas, setFilas] = useState<VinculacionAutomatica[]>([]);

  const [visto, setVisto] = useState<number>(leerVisto);

  const [descartadas, setDescartadas] = useState<Set<string>>(leerDescartadas);


  // Marca de "visto" al abrir el panel: sirve para resaltar como "Nuevo" lo que llegó desde la última revisión.
  const [vistoAlAbrir, setVistoAlAbrir] = useState<number>(0);

  // Aviso emergente anclado a la campana (reemplaza al toast global): solo lo ve DIOS y se oculta solo.
  const [aviso, setAviso] = useState<VinculacionAutomatica | null>(null);


  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = window.setTimeout(() => setAviso(null), AVISO_MS);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);


  /** Consulta la lista con promesas; `cargando` se enciende en `cargar` o, al montar siendo DIOS, en el ajuste de abajo. */
  const consultar = useCallback((): Promise<VinculacionAutomatica[]> => vinculacionesAutomaticasService.listar()
    .then((lista) => {
      setFilas(lista);
      return lista;
    })
    // se conserva la última lista
    .catch((): VinculacionAutomatica[] => [])
    .finally(() => setCargando(false)), []);

  const cargar = useCallback(async (): Promise<VinculacionAutomatica[]> => {
    setCargando(true);
    return consultar();
  }, [consultar]);

  useAjustarAlCambiar([esDios], () => {
    if (esDios) setCargando(true);
  }, { incluirMontaje: true });


  // El "visto" se calcula con la fecha del SERVIDOR (la de la última vinculación), no con el reloj del equipo:
  // si el reloj local va adelantado, las vinculaciones nuevas quedarían como ya vistas y la campana no avisaría.
  const marcarVisto = useCallback((lista: VinculacionAutomatica[]): void => {
    const ultima = Math.max(visto, ...lista.map((f) => new Date(f.fecha).getTime() || 0));
    if (ultima > visto) {
      guardarVisto(ultima);
      setVisto(ultima);
    }
  }, [visto]);


  useEffect(() => {
    if (esDios) void consultar();
  }, [esDios, consultar]);


  // Avisos en vivo: la instancia del socket puede crearse después de montar el botón.
  useEffect(() => {
    if (!esDios) return undefined;
    const alLlegar = (nueva: VinculacionAutomatica): void => {
      setFilas((previas) => (previas.some((f) => f.id === nueva.id) ? previas : [nueva, ...previas].slice(0, MAXIMO_EN_LISTA)));
      setAviso(nueva);
    };
    let observado = getSocket();
    observado?.on(VINCULACION_AUTOMATICA_EVENTO, alLlegar);
    const alCrearSocket = (evento: Event): void => {
      const socket = (evento as CustomEvent).detail;
      if (!socket || socket === observado) return;
      observado?.off(VINCULACION_AUTOMATICA_EVENTO, alLlegar);
      observado = socket;
      observado?.on(VINCULACION_AUTOMATICA_EVENTO, alLlegar);
    };
    window.addEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
    return () => {
      window.removeEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
      observado?.off(VINCULACION_AUTOMATICA_EVENTO, alLlegar);
    };
  }, [esDios]);


  // Si el aviso por socket se perdió (pestaña en segundo plano, reconexión), se resincroniza al volver a la pestaña.
  useEffect(() => {
    if (!esDios) return undefined;
    const alVolver = (): void => { if (document.visibilityState === 'visible') void cargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [esDios, cargar]);


  const filasVisibles = useMemo(() => filas.filter((f) => !descartadas.has(f.id)), [filas, descartadas]);


  const nuevas = useMemo(
    () => filasVisibles.filter((f) => new Date(f.fecha).getTime() > visto).length,
    [filasVisibles, visto],
  );


  const descartar = (ids: string[]): void => {
    const siguiente = new Set(descartadas);
    ids.forEach((id) => siguiente.add(id));
    guardarDescartadas(siguiente);
    setDescartadas(siguiente);
  };

  return {
    esDios,
    cargar,
    marcarVisto,
    filasVisibles,
    nuevas,
    descartar,
    abierto,
    setAbierto,
    cargando,
    filas,
    visto,
    vistoAlAbrir,
    setVistoAlAbrir,
    aviso,
    setAviso,
  };
}
