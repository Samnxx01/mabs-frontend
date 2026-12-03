import { useCallback, useEffect, useState } from 'react';
import {
  cambiarEstadoClave,
  consultarSincronizacion,
  eliminarClaveSistema,
  guardarClaveSistema,
  listarClavesSistema,
  sincronizarClaves,
} from '../api/clavesSistema.api';
import type { ClaveSistema } from '../types/clavesSistema.types';
import { useSincronizacion } from './useSincronizacion';
import { CLAVES_SISTEMA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';

const mensajeDe = (error: unknown, respaldo: string): string => (error instanceof Error ? error.message : respaldo);

/**
 * Estado y acciones de la pantalla de claves del sistema. El valor escrito solo vive aquí mientras se edita una clave:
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

  /** Abre la edición de una clave ('' agrega una variable nueva; null cierra), siempre con los campos vacíos. */
  const editar = useCallback((nombre: string | null) => {
    setEditando(nombre);
    setValor('');
    setNombreNuevo('');
  }, []);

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

  return { cambiarEstado, deClaves, claves, cargando, error, editando, valor, nombreNuevo, ocupada, setValor, setNombreNuevo, editar, guardar, quitar, recargar };
}
