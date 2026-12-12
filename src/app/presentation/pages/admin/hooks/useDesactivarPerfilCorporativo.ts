import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import {
  getConfigParametrizacionListarPerfil,
  getConfigListarRepresenteEmpresarial,
  deleteConfigParametrizacionDesactivarPerfilCoporativa,
} from '@/app/services/admin/desactivarPerfilCorporativoService';

export interface PerfilItem {
  _id?: string;
  iud?: string;
  razon_social?: string;
  estado?: boolean;
}

export interface RepresentanteItem {
  _id?: string;
  iud?: string;
  nombre_representante_legal?: string;
  cargo_representante_legal?: string;
}

/**
 * Desactivación del perfil corporativo y listado de representantes, con refresco en tiempo real.
 * @returns Estado y acciones de la pantalla.
 */
export function useDesactivarPerfilCorporativo() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [perfiles, setPerfiles] = useState<PerfilItem[]>([]);
  const [selectedPerfilId, setSelectedPerfilId] = useState<string>('');
  const [loadingRepresentantes, setLoadingRepresentantes] = useState(true);
  const [representantes, setRepresentantes] = useState<RepresentanteItem[]>([]);

  const cargarPerfiles = async (): Promise<void> => {
    setLoading(true);
    try {
      const res = await getConfigParametrizacionListarPerfil();
      const perfilesActivos = Array.isArray(res?.perfiles) ? res.perfiles : [];
      setPerfiles(perfilesActivos);
    } catch (error) {
      console.error('Error cargando perfiles corporativos:', error);
      toast.error('No se pudieron cargar los perfiles corporativos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    cargarPerfiles();
  }, []);

  const cargarRepresentantes = async (): Promise<void> => {
    setLoadingRepresentantes(true);
    try {
      const res = await getConfigListarRepresenteEmpresarial();
      setRepresentantes(Array.isArray(res?.representantes) ? res.representantes : []);
    } catch (error) {
      console.error('Error cargando representantes:', error);
      toast.error('No se pudieron cargar los representantes');
    } finally {
      setLoadingRepresentantes(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    cargarRepresentantes();
  }, []);

  // Tiempo real: el servidor avisa (scopes 'perfil' / 'representantes') cuando cambian; solo se vuelve a consultar.
  useCorporativoRealtime(() => cargarPerfiles(), ['perfil']);
  useCorporativoRealtime(() => cargarRepresentantes(), ['representantes']);

  const perfilSeleccionado = useMemo(
    () => perfiles.find((p) => String(p._id || p.iud || '') === selectedPerfilId),
    [perfiles, selectedPerfilId]
  );

  const handleDesactivar = async (): Promise<void> => {
    if (!selectedPerfilId) {
      toast.error('Selecciona un perfil corporativo');
      return;
    }

    setSubmitting(true);
    try {
      const res = await deleteConfigParametrizacionDesactivarPerfilCoporativa(selectedPerfilId);

      if (!res?.ok) {
        toast.error(res?.msg || 'No se pudo desactivar el perfil corporativo');
        return;
      }

      toast.success('Perfil corporativo desactivado correctamente');
      setSelectedPerfilId('');
      await cargarPerfiles();
    } catch (error) {
      console.error('Error desactivando perfil corporativo:', error);
      toast.error('Error desactivando perfil corporativo');
    } finally {
      setSubmitting(false);
    }
  };

  return {
    loading, submitting, perfiles, selectedPerfilId, setSelectedPerfilId, perfilSeleccionado,
    loadingRepresentantes, representantes, cargarRepresentantes, handleDesactivar,
  };
}
