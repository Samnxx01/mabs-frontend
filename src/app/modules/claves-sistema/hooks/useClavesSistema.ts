import { useCallback, useEffect, useRef, useState } from 'react';
import { mensajeVisible } from '@/app/modules/parametrizacion-sistema/utils/mensajeError';
import {
  cambiarEstadoClave,
  consultarSincronizacion,
  consultarValorClave,
  eliminarClaveSistema,
  guardarClaveSistema,
  listarClavesSistema,
  sincronizarClaves,
} from '../api/clavesSistema.api';
import type { ClaveSistema } from '../types/clavesSistema.types';
import { useSincronizacion } from './useSincronizacion';
import { useSeleccionClaves } from './useSeleccionClaves';
import { CLAVES_SISTEMA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';

const mensajeDe = (error: unknown, respaldo: string): string => (error instanceof Error ? error.message : respaldo);

/**
 * Estado y acciones de la pantalla de claves del sistema. El valor (consultado o escrito) solo vive aquí mientras se edita:
 * se descarta al guardar, al cancelar o al pasar a otra.
 */
export function useClavesSistema() {
  const [claves, setClaves] = useState<ClaveSistema[]>([]);
  const deClaves = useSincronizacion(consultarSincronizacion, sincronizarClaves);
  const { recargar: recargarDeClaves } = deClaves;
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [valor, setValor] = useState('');
  const [nombreNuevo, setNombreNuevo] = useState('');
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [hayActual, setHayActual] = useState(false);
  const [cargandoValor, setCargandoValor] = useState(false);
  const [avisoValor, setAvisoValor] = useState<string | null>(null);
  // Descarta la respuesta de una consulta si mientras tanto se cerró o se abrió otra variable.
  const turno = useRef(0);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      void recargarDeClaves();
      setClaves(await listarClavesSistema());
    } catch (e) {
      setError(mensajeDe(e, 'No se pudieron cargar las claves.'));
    } finally {
      setCargando(false);
    }
  }, [recargarDeClaves]);

  useEffect(() => {
    void recargar();
    // Otra sesión cambió una clave: se vuelve a consultar (no toca lo que se esté escribiendo).
    const alAvisar = (): void => { void recargar(); };
    window.addEventListener(CLAVES_SISTEMA_BROWSER_EVENT, alAvisar);
    return () => window.removeEventListener(CLAVES_SISTEMA_BROWSER_EVENT, alAvisar);
  }, [recargar]);

  /** Abre la edición de una variable cargando su valor actual ('' agrega una nueva; null cierra). */
  const editar = useCallback((nombre: string | null) => {
    const propio = ++turno.current;
    setEditando(nombre);
    setValor('');
    setNombreNuevo('');
    setHayActual(false);
    setAvisoValor(null);
    const clave = claves.find((item) => item.nombre === nombre);
    const tieneValor = Boolean(clave && (clave.parametrizada || clave.origen === 'ENTORNO'));
    setCargandoValor(tieneValor);
    if (!clave || !tieneValor) return;
    consultarValorClave(clave.nombre)
      .then((actual) => {
        if (turno.current !== propio) return;
        setValor(actual);
        setHayActual(true);
      })
      .catch((e) => {
        if (turno.current === propio) setAvisoValor(mensajeVisible(e, 'No se pudo consultar el valor actual.'));
      })
      .finally(() => {
        if (turno.current === propio) setCargandoValor(false);
      });
  }, [claves]);

  /** Guarda la clave en edición o la nueva y devuelve su nombre; lanza el error para que la pantalla lo avise. */
  const guardar = useCallback(async (): Promise<string> => {
    const nombre = editando || nombreNuevo.trim();
    if (editando === null || !nombre || !valor.trim()) throw new Error('Escribe el nombre y el valor.');
    if (editando === '' && claves.some((clave) => clave.nombre === nombre)) {
      throw new Error(`${nombre} ya está en la lista: usa Editar.`);
    }
    setOcupada(nombre);
    try {
      await guardarClaveSistema(nombre, valor);
      editar(null);
      await recargar();
      return nombre;
    } finally {
      setOcupada(null);
    }
  }, [editando, nombreNuevo, valor, claves, editar, recargar]);

  /** Quita una clave de la colección. */
  const quitar = useCallback(async (nombre: string) => {
    setOcupada(nombre);
    try {
      await eliminarClaveSistema(nombre);
      await recargar();
    } finally {
      setOcupada(null);
    }
  }, [recargar]);

  const seleccion = useSeleccionClaves(claves, setOcupada, recargar);

  /** Activa o desactiva una clave. */
  const cambiarEstado = useCallback(async (nombre: string, estado: boolean) => {
    setOcupada(nombre);
    try {
      await cambiarEstadoClave(nombre, estado);
      await recargar();
    } finally {
      setOcupada(null);
    }
  }, [recargar]);

  return { seleccion, cambiarEstado, deClaves, claves, cargando, error, editando, valor, hayActual, cargandoValor, avisoValor, nombreNuevo, ocupada, setValor, setNombreNuevo, editar, guardar, quitar, recargar };
}
