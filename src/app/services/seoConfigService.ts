import { apiFetch } from './api';

export interface SeoConfig {
  siteUrl: string;
  seoTitle: string;
  seoDescription: string;
  googleVerification: string;
  bingVerification: string;
  publicPaths: string[];
  disallowPaths: string[];
  indexable: boolean;
}

interface SeoAdminResponse {
  ok: boolean;
  msg?: string;
  config: SeoConfig;
  /** Valores que realmente se usan (BD + variables de entorno + defaults). */
  efectiva?: SeoConfig;
}

// Con JWT — solo desde el admin
export const obtenerSeoConfigAdmin = (): Promise<SeoAdminResponse> =>
  apiFetch('/api/seo/configuracion/admin', { method: 'GET' });

export const guardarSeoConfig = (config: SeoConfig): Promise<SeoAdminResponse> =>
  apiFetch('/api/seo/configuracion', { method: 'PUT', body: { config } });
