import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { BrandingConfig, obtenerBrandingPrivado } from '@/app/services/brandingWidget';
import { getPerfilSeguridadTipoDocumentos, getPerfilSeguridadListarTipoGenero, getPerfilSeguridadListarTipoNacionalidad, getPerfilSeguridadListarTipoPrefijo, getSeguridadListarPaisesDepartamentosCiudades } from '@/app/services/admin/parametrizacionService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

export interface TipoDocumento {
  tipos: string;
  nombreDocumento: string;
  iud: string;
}

export interface Genero {
  nombre_genero: string;
  id: string;
}

export interface Nacionalidad {
  naciondalidadss: string;
  siglaNaciona: string;
  iud: string;
}

export interface Prefijo {
  iud: string;
  prefijoTelefonicoPais: string;
}

export interface Pais {
  Id: string;
  nombre_pais: string;
  codigoISO2: string;
}

export interface Ciudad {
  ciudadId: string;
  nombre_ciudad: string;
}

export interface Departamento {
  departamentoId: string;
  nombre_Dapartamento: string;
  codigo_postal: string;
  ciudades: Ciudad[];
}

export interface LocationData {
  pais: Pais;
  departamentos: Departamento[];
}

export interface ParametrizacionData {
  tiposDocumento: TipoDocumento[];
  generos: Genero[];
  nacionalidades: Nacionalidad[];
  prefijos: Prefijo[];
  locationData: LocationData | null;
}

export interface SectionConfig {
  enabled: boolean;
  title: string;
}

export interface ParametrizacionSistemaConfig {
  headerTitle: string;
  headerSubtitle: string;
  catalogTitle: string;
  sections: {
    tiposDocumento: SectionConfig;
    generos: SectionConfig;
    nacionalidades: SectionConfig;
    prefijos: SectionConfig;
    ubicaciones: SectionConfig;
  };
}

const DEFAULT_CONFIG: ParametrizacionSistemaConfig = {
  headerTitle: 'Parametrizacion del Sistema',
  headerSubtitle: 'Configuracion de catalogos y parametros del sistema',
  catalogTitle: 'Catalogos del Sistema',
  sections: {
    tiposDocumento: { enabled: true, title: 'Tipos de Documento' },
    generos: { enabled: true, title: 'Generos' },
    nacionalidades: { enabled: true, title: 'Nacionalidades' },
    prefijos: { enabled: true, title: 'Prefijos Telefonicos' },
    ubicaciones: { enabled: true, title: 'Ubicaciones (Pais, Departamentos y Ciudades)' }
  }
};

const mergeConfig = (incoming?: Partial<ParametrizacionSistemaConfig>): ParametrizacionSistemaConfig => {
  if (!incoming) return DEFAULT_CONFIG;
  return {
    ...DEFAULT_CONFIG,
    ...incoming,
    sections: {
      ...DEFAULT_CONFIG.sections,
      ...(incoming.sections || {})
    }
  };
};

/**
 * Consulta los catálogos del sistema y la configuración de la vista, y los mantiene al día.
 * @returns Estado de carga, error, textos de la vista y catálogos.
 */
export function useParametrizacionVista() {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [viewConfig, setViewConfig] = useState<ParametrizacionSistemaConfig>(DEFAULT_CONFIG);
  const [data, setData] = useState<ParametrizacionData>({
    tiposDocumento: [],
    generos: [],
    nacionalidades: [],
    prefijos: [],
    locationData: null
  });

  /** Consulta catálogos y branding y los pinta; lanza el error para que decida quien llama. */
  const consultar = async (): Promise<void> => {
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

    const [
      tiposDocResponse,
      generosResponse,
      nacionalidadesResponse,
      prefijosResponse,
      locationResponse,
      brandingResponse
    ] = await Promise.all([
      getPerfilSeguridadTipoDocumentos(API_BASE_URL),
      getPerfilSeguridadListarTipoGenero(API_BASE_URL),
      getPerfilSeguridadListarTipoNacionalidad(API_BASE_URL),
      getPerfilSeguridadListarTipoPrefijo(API_BASE_URL),
      getSeguridadListarPaisesDepartamentosCiudades(API_BASE_URL),
      obtenerBrandingPrivado()
    ]);

    const branding = (brandingResponse || {}) as BrandingConfig;
    const parametrizacionWidget = (branding.widgets as Record<string, unknown> | undefined)
      ?.parametrizacionSistema as Partial<ParametrizacionSistemaConfig> | undefined;
    setViewConfig(mergeConfig(parametrizacionWidget));

    setData({
      tiposDocumento: tiposDocResponse?.tipos || [],
      generos: generosResponse?.generos || [],
      nacionalidades: nacionalidadesResponse?.nacionalidades || [],
      prefijos: prefijosResponse?.prefijos || [],
      locationData: locationResponse?.ok
        ? {
            pais: locationResponse.pais,
            departamentos: locationResponse.departamentos
          }
        : null
    });
  };

  const fetchParametrizacion = async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      await consultar();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar parametrizacion';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    fetchParametrizacion();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- carga inicial única; fetchParametrizacion se recrea en cada render
  }, []);

  /** Recarga en vivo: sin indicador de carga ni avisos; si falla se conserva lo visible. */
  const recargarEnSilencio = (): void => {
    consultar().then(() => setError(null)).catch(() => { /* se conserva lo visible */ });
  };

  useParametrizacionRealtime(['branding-widget'], recargarEnSilencio);
  useContenidoPublicoEnVivo('branding-widget', recargarEnSilencio);
  useContenidoPublicoEnVivo('ubicacion-colombia', recargarEnSilencio);
  useEventoRealtime('catalogosPerfil', recargarEnSilencio);

  return { loading, error, viewConfig, data };
}
