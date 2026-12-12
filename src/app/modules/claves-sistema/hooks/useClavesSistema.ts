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
import { useSeleccionClaves } from './useSeleccionClaves';
import { CLAVES_SISTEMA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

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
  const [ocupada, setOcupada] = useState<string | null>(null);

  /**
   * Consulta las claves con promesas (los setState quedan dentro de callbacks) y apaga `cargando`.
   * Los indicadores se encienden en `recargar` o, al montar, en el ajuste de abajo.
   */
  const consultarClaves = useCallback(() => {
    void recargarDeClaves(); // async: no lanza de forma síncrona
    return listarClavesSistema()
      .then(setClaves)
      .catch((e: unknown) => setError(mensajeDe(e, 'No se pudieron cargar las claves.')))
      .finally(() => setCargando(false));
  }, [recargarDeClaves]);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    await consultarClaves();
  }, [consultarClaves]);

  // Al montar (o si cambia la consulta) los indicadores se encienden durante el render, como antes lo hacía `recargar`.
  useAjustarAlCambiar([consultarClaves], () => {
    setCargando(true);
    setError(null);
  }, { incluirMontaje: true });

  useEffect(() => {
    void consultarClaves();
    // Otra sesión cambió una clave: se vuelve a consultar (no toca lo que se esté escribiendo).
    const alAvisar = (): void => { void recargar(); };
    window.addEventListener(CLAVES_SISTEMA_BROWSER_EVENT, alAvisar);
    return () => window.removeEventListener(CLAVES_SISTEMA_BROWSER_EVENT, alAvisar);
  }, [consultarClaves, recargar]);

  /** Abre (o cierra con null) la edición de una clave, siempre con el campo vacío. */
  const editar = useCallback((nombre: string | null) => {
    setEditando(nombre);
    setValor('');
  }, []);

  /** Guarda la clave en edición; lanza el error para que la pantalla lo avise. */
  const guardar = useCallback(async () => {
    if (!editando || !valor.trim()) return;
    setOcupada(editando);
    try {
      await guardarClaveSistema(editando, valor);
      editar(null);
      await recargar();
    } finally {
      setOcupada(null);
    }
  }, [editando, valor, editar, recargar]);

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

  /** Selección para activar o desactivar varias claves parametrizadas a la vez. */
  const seleccion = useSeleccionClaves(claves, setOcupada, recargar);

  return { cambiarEstado, seleccion, deClaves, claves, cargando, error, editando, valor, ocupada, setValor, editar, guardar, quitar, recargar };
}
