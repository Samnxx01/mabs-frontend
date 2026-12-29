import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  desactivarGobernanzaModulo,
  fetchGobernanzaModulosDesactivados,
  type GobernanzaModuloDesactivado,
} from '@/app/services/gobernanza/support/gobernanzaModuloService';

const mensaje = (error: unknown, alterno: string) => (error instanceof Error ? error.message : alterno);

/** Carga los módulos desactivados y permite borrarlos definitivamente. */
export function useModulosDesactivados() {
  const [modulos, setModulos] = useState<GobernanzaModuloDesactivado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [eliminando, setEliminando] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let vigente = true;
    fetchGobernanzaModulosDesactivados()
      .then((lista) => { if (vigente) { setModulos(lista); setError(''); } })
      .catch((err: unknown) => { if (vigente) setError(mensaje(err, 'Error al cargar los desactivados')); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [revision]);

  const eliminar = useCallback(async (modulo: GobernanzaModuloDesactivado) => {
    setEliminando(modulo.id);
    try {
      await desactivarGobernanzaModulo(modulo.slug, true, true);
      toast.success(`Módulo «${modulo.label}» eliminado definitivamente.`);
      setRevision((valor) => valor + 1);
    } catch (err: unknown) {
      toast.error(mensaje(err, 'Error al eliminar'));
    } finally {
      setEliminando('');
    }
  }, []);

  return { modulos, cargando, error, eliminando, eliminar };
}
