import { apiFetch } from '@/app/services/api';

/** Valores públicos que el navegador necesita en ejecución. */
export interface ConfiguracionPublica {
  siteKey: string;
  googleClientId: string;
  wompiPublicKey: string;
}

const texto = (valor: unknown): string => (typeof valor === 'string' ? valor.trim() : '');

/** Respaldo: lo que se incluyó al compilar. */
export const configuracionDeCompilacion = (): ConfiguracionPublica => ({
  siteKey: texto(import.meta.env.SiteKey),
  googleClientId: texto(import.meta.env.VITE_GOOGLE_CLIENT_ID),
  wompiPublicKey: texto(import.meta.env.VITE_WOMPI_PUBLIC_KEY),
});

let enCurso: Promise<ConfiguracionPublica> | null = null;

/**
 * Configuración del backend, con la de compilación como respaldo por campo. Se pide una vez por carga de página; si la
 * consulta falla no se recuerda, para reintentar.
 */
export const obtenerConfiguracionPublica = (): Promise<ConfiguracionPublica> => {
  enCurso ??= apiFetch('/api/seguridad/configuracion-publica', { method: 'GET', useAuth: false })
    .then((res: { data?: Partial<ConfiguracionPublica> }) => {
      const base = configuracionDeCompilacion();
      return {
        siteKey: texto(res?.data?.siteKey) || base.siteKey,
        googleClientId: texto(res?.data?.googleClientId) || base.googleClientId,
        wompiPublicKey: texto(res?.data?.wompiPublicKey) || base.wompiPublicKey,
      };
    })
    .catch(() => {
      enCurso = null;
      return configuracionDeCompilacion();
    });
  return enCurso;
};
