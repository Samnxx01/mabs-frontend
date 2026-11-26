import { useCallback, useEffect, useState } from 'react';
import {
  cambiarEstadoClave,
  consultarSincronizacion,
  consultarSincronizacionUrls,
  eliminarClaveSistema,
  guardarClaveSistema,
  listarClavesSistema,
  sincronizarClaves,
  sincronizarUrls,
} from '../api/clavesSistema.api';
import type { ClaveSistema } from '../types/clavesSistema.types';
import { useSincronizacion } from './useSincronizacion';

const mensajeDe = (error: unknown, respaldo: string): string => (error instanceof Error ? error.message : respaldo);

/**
 * Estado y acciones de la pantalla de claves del sistema. El valor escrito solo vive aquí mientras se edita una clave:
 * se descarta al guardar, al cancelar o al pasar a otra.
 */
export function useClavesSistema() {
  const [claves, setClaves] = useState<ClaveSistema[]>([]);
  const deClaves = useSincronizacion(consultarSincronizacion, sincronizarClaves);
  const deUrls = useSincronizacion(consultarSincronizacionUrls, sincronizarUrls);
  const { recargar: recargarDeClaves } = deClaves;
  const { recargar: recargarDeUrls } = deUrls;
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [valor, setValor] = useState('');
  const [ocupada, setOcupada] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      void recargarDeClaves();
      void recargarDeUrls();
      setClaves(await listarClavesSistema());
    } catch (e) {
      setError(mensajeDe(e, 'No se pudieron cargar las claves.'));
    } finally {
      setCargando(false);
    }
  }, [recargarDeClaves, recargarDeUrls]);

  useEffect(() => { void recargar(); }, [recargar]);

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

  return { cambiarEstado, deClaves, deUrls, claves, cargando, error, editando, valor, ocupada, setValor, editar, guardar, quitar, recargar };
}
