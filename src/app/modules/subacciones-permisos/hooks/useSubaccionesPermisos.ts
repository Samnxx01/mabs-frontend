import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
  bloquearSubaccion,
  permitirTodasSubacciones,
  desbloquearSubaccion,
  listarRolesParametrizables,
  obtenerMatrizSubacciones,
} from '../api/subacciones.api';
import type {
  FiltroEstadoSubaccion,
  FormularioSubacciones,
  FuenteRol,
  MatrizSubacciones,
  RolParametrizable,
  SubaccionApi,
} from '../types/subacciones.types';

const mensajeError = (e: unknown, fallback: string): string =>
  e instanceof Error && e.message ? e.message : fallback;

/** Clave única de una API dentro de la pantalla (verbo + path). */
export const claveSubaccion = (api: Pick<SubaccionApi, 'method' | 'path'>): string => `${api.method} ${api.path}`;

/** ¿La API coincide con el texto buscado (path, etiqueta o verbo)? */
const coincideEstado = (api: SubaccionApi, filtro: FiltroEstadoSubaccion): boolean =>
  filtro === 'TODAS' || (filtro === 'CON_HERENCIA' ? Boolean(api.relaciones?.herencias.length)
    : filtro === 'DENTRO_TECHO' || filtro === 'FUERA_TECHO' ? api.relaciones?.techo === filtro : api.estado === filtro);

const coincideBusqueda = (api: SubaccionApi, texto: string): boolean => {
  if (!texto) return true;
  return `${api.method} ${api.path} ${api.etiqueta ?? ''}`.toLowerCase().includes(texto);
};

/**
 * Estado y acciones de la pantalla de permisos por sub-acción.
 *
 * Flujo: se elige la fuente de roles → se cargan los roles → al elegir un rol se carga su matriz → cada
 * interruptor bloquea o desbloquea una API (PUT/DELETE) y la matriz se recarga para reflejar el estado real
 * que calcula el servidor. Solo el super usuario puede usar estos endpoints; cualquier otro recibe un error
 * que se muestra como aviso.
 *
 * @returns Modelo de vista con datos, filtros y acciones.
 */
export function useSubaccionesPermisos() {
  const [fuente, setFuenteState] = useState<FuenteRol>('roles');
  const [roles, setRoles] = useState<RolParametrizable[]>([]);
  const [rolId, setRolIdState] = useState<string>('');
  const [matriz, setMatriz] = useState<MatrizSubacciones | null>(null);
  const [cargandoRoles, setCargandoRoles] = useState(false);
  const [cargandoMatriz, setCargandoMatriz] = useState(false);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstadoSubaccion>('TODAS');

  /** Descarta respuestas de peticiones viejas si el usuario cambió de fuente o de rol mientras cargaban. */
  const secuencia = useRef(0);

  const cargarMatriz = useCallback(async (rol: string, fuenteElegida: FuenteRol) => {
    if (!rol) {
      setMatriz(null);
      return;
    }
    const turno = ++secuencia.current;
    setCargandoMatriz(true);
    try {
      const data = await obtenerMatrizSubacciones(rol, fuenteElegida);
      if (turno === secuencia.current) setMatriz(data);
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo cargar la matriz de sub-acciones.'));
      if (turno === secuencia.current) setMatriz(null);
    } finally {
      if (turno === secuencia.current) setCargandoMatriz(false);
    }
  }, []);

  // Al montar y al cambiar la fuente se enciende la carga de roles durante el render (no en el efecto).
  useAjustarAlCambiar([fuente], () => setCargandoRoles(true), { incluirMontaje: true });

  useEffect(() => {
    const turno = ++secuencia.current;
    listarRolesParametrizables(fuente)
      .then((lista) => {
        if (turno === secuencia.current) setRoles(lista);
      })
      .catch((e: unknown) => {
        toast.error(mensajeError(e, 'No se pudieron cargar los roles.'));
        if (turno === secuencia.current) setRoles([]);
      })
      .finally(() => {
        if (turno === secuencia.current) setCargandoRoles(false);
      });
  }, [fuente]);

  /** Cambia la fuente de roles y limpia el rol y la matriz elegidos. */
  const setFuente = useCallback((nueva: FuenteRol) => {
    setFuenteState(nueva);
    setRolIdState('');
    setMatriz(null);
  }, []);

  /** Elige un rol y carga su matriz. */
  const seleccionarRol = useCallback((id: string) => {
    setRolIdState(id);
    void cargarMatriz(id, fuente);
  }, [cargarMatriz, fuente]);

  /** Recarga la matriz del rol elegido. */
  const recargar = useCallback(() => cargarMatriz(rolId, fuente), [cargarMatriz, rolId, fuente]);

  /** Vuelve a pedir la matriz del rol elegido sin mostrar la carga. */
  const recargarEnSilencio = async (): Promise<void> => {
    if (!rolId) return;
    // No avanza la secuencia: hacerlo descartaría una carga visible en curso y dejaría su indicador activo.
    const turno = secuencia.current;
    const data = await obtenerMatrizSubacciones(rolId, fuente);
    if (turno === secuencia.current) setMatriz(data);
  };

  // Cambios de roles o permisos hechos en otra sesión.
  useGobernanzaRealtime(recargarEnSilencio);
  // Bloqueos, acciones o modo del rol cambiados: afectan lo que muestra la matriz.
  useEventoRealtime(['subaccionesRol', 'accionesRol', 'modosAutorizacionRol'], () => {
    recargarEnSilencio().catch(() => { /* se conserva la matriz visible */ });
  });

  /**
   * Bloquea la API si estaba permitida o quita el bloqueo si estaba bloqueada. Tras guardar recarga la matriz.
   * Una API en `SIN_ACCION_EN_ROL` no se puede bloquear desde aquí (el motor ya la deniega).
   */
  const alternarBloqueo = useCallback(async (api: SubaccionApi) => {
    if (!rolId || guardando || api.estado === 'SIN_ACCION_EN_ROL') return;
    const clave = claveSubaccion(api);
    setGuardando(clave);
    try {
      const datos = { fuente, path: api.path, method: api.method };
      if (api.estado === 'BLOQUEADA') {
        await desbloquearSubaccion(rolId, datos);
        toast.success('Bloqueo retirado: el rol vuelve a heredar el permiso.');
      } else {
        await bloquearSubaccion(rolId, datos);
        toast.success('Sub-acción bloqueada para el rol.');
      }
      await cargarMatriz(rolId, fuente);
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo guardar el cambio.'));
    } finally {
      setGuardando(null);
    }
  }, [rolId, fuente, cargarMatriz, guardando]);

  const permitirTodas = useCallback(async () => {
    if (!rolId || guardando || cargandoMatriz) return;
    setGuardando('TODAS');
    try {
      const resultado = await permitirTodasSubacciones(rolId, fuente);
      toast.success(resultado.eliminadas + ' bloqueo(s) retirado(s). Se conserva el techo del rol.');
      await cargarMatriz(rolId, fuente);
    } catch (e) { toast.error(mensajeError(e, 'No se pudieron permitir todas las APIs.')); }
    finally { setGuardando(null); }
  }, [rolId, fuente, guardando, cargandoMatriz, cargarMatriz]);

  /** Aplica la búsqueda y el filtro de estado; descarta los formularios que quedan sin APIs. */
  const formulariosFiltrados = useMemo<FormularioSubacciones[]>(() => {
    if (!matriz) return [];
    const texto = busqueda.trim().toLowerCase();
    const pasa = (api: SubaccionApi) => (
      coincideEstado(api, filtroEstado) && coincideBusqueda(api, texto)
    );
    return matriz.formularios
      .map((f) => ({ ...f, apis: f.apis.filter(pasa) }))
      .filter((f) => f.apis.length > 0);
  }, [matriz, busqueda, filtroEstado]);

  /** Igual que `formulariosFiltrados`, para las APIs sin formulario vinculado. */
  const sinFormularioFiltradas = useMemo<SubaccionApi[]>(() => {
    if (!matriz) return [];
    const texto = busqueda.trim().toLowerCase();
    return matriz.sinFormulario.filter((api) => (
      coincideEstado(api, filtroEstado) && coincideBusqueda(api, texto)
    ));
  }, [matriz, busqueda, filtroEstado]);

  const descargarMatriz = () => {
    if (!matriz) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(matriz, null, 2)], { type: 'application/json' }));
    const enlace = document.createElement('a');
    enlace.href = url; enlace.download = 'apis-relaciones-' + fuente + '-' + rolId + '.json'; enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return {
    descargarMatriz,
    fuente,
    setFuente,
    roles,
    rolId,
    seleccionarRol,
    matriz,
    cargandoRoles,
    cargandoMatriz,
    guardando,
    busqueda,
    setBusqueda,
    filtroEstado,
    setFiltroEstado,
    formulariosFiltrados,
    sinFormularioFiltradas,
    recargar,
    alternarBloqueo,
    permitirTodas,
  };
}
