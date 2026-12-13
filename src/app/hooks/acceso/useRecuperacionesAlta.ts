/** Coordina lecturas, scope y reintentos; el panel solo presenta el estado devuelto. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { esUsuarioDios } from '@/app/utils/esDios';
import { listarRecuperacionesAlta, reintentarRecuperacionAlta, conciliarRecuperacionAlta } from '@/app/services/acceso/recuperacionAltasService';
import type { EstadoRecuperacionAlta, ListaRecuperacionesAlta } from '@/app/types/acceso/recuperacionAltas';
import { RECUPERACION_ALTA_BROWSER_EVENT } from '@/app/realtime/recuperacionAltaEvents';

/** Panel optativo para plataforma; las APIs comprueban de nuevo el requisito de administrador raiz. */
export function useRecuperacionesAlta() {
  const { user, token } = useAuth();
  const permitido = Boolean(token) && esUsuarioDios(user);
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState<EstadoRecuperacionAlta | ''>('');
  const [pagina, setPagina] = useState<ListaRecuperacionesAlta>({ tareas: [], siguiente: null, limite: 50 });
  const [cursor, setCursor] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [reintentando, setReintentando] = useState<string | null>(null);
  const [mensajeConciliacion, setMensajeConciliacion] = useState('');
  const key = JSON.stringify([user?._id, user?.auth?.tenantScope, permitido, abierto, estado, cursor]);
  // El ámbito es un objeto nuevo por clave; se renueva durante el render al comparar con la clave previa (sin escribir refs).
  const [ambito, setAmbito] = useState({ key });
  let scope = ambito;
  const cambioAmbito = ambito.key !== key;
  if (cambioAmbito) { scope = { key }; setAmbito(scope); }
  const contexto = useRef(scope), activo = useRef(false), lectura = useRef(0);
  const peticion = useRef<AbortController | null>(null), bloqueo = useRef<{ scope: object; promesa: Promise<void> } | null>(null);
  // Marcas de propiedad por ámbito (último dato recibido, último estado visible y bloqueo vigente): se leen en el render, por eso son estado.
  const [ultimaLectura, setUltimaLectura] = useState<object | null>(null);
  const [estadoScope, setEstadoScope] = useState<object | null>(null);
  const [bloqueoScope, setBloqueoScope] = useState<object | null>(null);
  // Cada ámbito nuevo (actor, apertura, filtro o página) se marca en carga durante el render; el efecto solo lee.
  if (cambioAmbito && permitido && abierto) { setEstadoScope(scope); setCargando(true); setError(''); }
  // El ámbito vigente se sincroniza antes que el resto de efectos (se declara primero).
  useEffect(() => { contexto.current = scope; });
  useEffect(() => { activo.current = true; return () => { activo.current = false; peticion.current?.abort(); }; }, []);
  const vigente = useCallback(() => activo.current && contexto.current === scope, [scope]);
  /** Pide la página sin marcar la carga. Una respuesta antigua no puede restaurar tareas de otro actor, filtro o apertura. */
  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- Falso positivo: el compilador infiere los setters (estables) como dependencias; listarlos haría inestable el callback y repetiría la lectura.
  const leer = useCallback((): Promise<void> => {
    if (!permitido || !abierto || !vigente()) return Promise.resolve();
    const secuencia = ++lectura.current;
    peticion.current?.abort();
    const controller = new AbortController(); peticion.current = controller;
    return listarRecuperacionesAlta(estado, controller.signal, cursor)
      .then((datos) => { if (vigente() && secuencia === lectura.current) { setUltimaLectura(scope); setPagina(datos); } })
      .catch((err) => {
        if (vigente() && secuencia === lectura.current && !controller.signal.aborted) setError(err instanceof Error ? err.message : 'No se pudo consultar la recuperacion.');
      })
      .finally(() => { if (vigente() && secuencia === lectura.current) setCargando(false); });
  }, [permitido, abierto, estado, cursor, scope, vigente]);
  /** Refresco a petición: marca la carga del ámbito vigente y vuelve a leer. */
  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- Falso positivo: los setters de estado son estables y no hace falta declararlos como dependencias.
  const refrescar = useCallback(async () => {
    if (!permitido || !abierto || !vigente()) return;
    setEstadoScope(scope); setCargando(true); setError('');
    await leer();
  }, [permitido, abierto, scope, vigente, leer]);
  useEffect(() => {
    void leer();
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    const lecturaCierre = lectura; return () => { ++lecturaCierre.current; peticion.current?.abort(); };
  }, [leer]);
  useEffect(() => {
    if (!permitido || !abierto) return;
    // El polling acotado recupera avisos perdidos entre nodos aunque no exista un adaptador distribuido de sockets.
    let diferido: ReturnType<typeof setTimeout> | undefined;
    const invalidar = () => { clearTimeout(diferido); diferido = setTimeout(() => { void refrescar(); }, 250); };
    const timer = setInterval(() => { void refrescar(); }, 30_000);
    window.addEventListener(RECUPERACION_ALTA_BROWSER_EVENT, invalidar);
    return () => { clearInterval(timer); clearTimeout(diferido); window.removeEventListener(RECUPERACION_ALTA_BROWSER_EVENT, invalidar); };
  }, [permitido, abierto, refrescar]);
  /** Un solo POST por apertura/actor; un fallo de la lectura posterior no repite el POST confirmado. */
  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- Falso positivo: el compilador infiere los setters (estables) como dependencias; las dependencias manuales son las correctas.
  const ejecutar = useCallback((id: string, conciliar = false): Promise<void> => {
    if (!permitido || !abierto || !vigente()) return Promise.resolve();
    if (bloqueo.current) return bloqueo.current.promesa;
    setEstadoScope(scope); setReintentando(id); setError(''); setMensajeConciliacion('');
    const promesa = Promise.resolve().then(async () => {
      try {
        if (!vigente()) return;
        if (conciliar) { const resultado = await conciliarRecuperacionAlta(id); if (vigente()) setMensajeConciliacion(resultado.msg); }
        else await reintentarRecuperacionAlta(id);
        if (vigente()) await refrescar();
      }
      catch (err) { if (vigente()) setError(err instanceof Error ? err.message : 'No se pudo solicitar el reintento.'); }
      finally { if (bloqueo.current?.promesa === promesa) { bloqueo.current = null; setBloqueoScope(null); } if (vigente()) setReintentando(null); }
    });
    bloqueo.current = { scope, promesa }; setBloqueoScope(scope); return promesa;
  }, [permitido, abierto, scope, vigente, refrescar]);
  return { permitido, abierto, setAbierto, estado, setEstado: (valor: EstadoRecuperacionAlta | '') => { setCursor(''); setEstado(valor); }, refrescar,
    reintentar: (id: string) => ejecutar(id), conciliar: (id: string) => ejecutar(id, true),
    mensajeConciliacion: estadoScope === scope ? mensajeConciliacion : '',
    inicio: () => setCursor(''), hayAnterior: Boolean(cursor), siguiente: ultimaLectura === scope ? pagina.siguiente : null,
    avanzar: () => { if (ultimaLectura === scope && pagina.siguiente) setCursor(pagina.siguiente); },
    tareas: ultimaLectura === scope ? pagina.tareas : [], cargando: cargando && estadoScope === scope,
    error: estadoScope === scope ? error : '', reintentando: bloqueoScope === scope ? reintentando : null };
}
