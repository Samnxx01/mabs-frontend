import { loadEnv } from 'vite';

// This value is used by Node during the build; SEO_API_URL is never injected into React.
export function resolveSeoBuildApi(mode, root, environment = process.env) {
  const files = loadEnv(mode, root, ['SEO_', 'VITE_']);
  return String(
    environment.SEO_API_URL || environment.VITE_API_URL || environment.VITE_API_BASE_URL
    || files.SEO_API_URL || files.VITE_API_URL || files.VITE_API_BASE_URL || '',
  ).replace(/\/+$/, '');
}
