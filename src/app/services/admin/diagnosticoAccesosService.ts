import { apiFetch } from '../api';

const ruta = `${import.meta.env.VITE_API_BASE_URL ?? '/api'}/seguridad/rutas/diagnostico-accesos`;

export async function descargarDiagnosticoAccesos(): Promise<void> {
  const respuesta = await apiFetch(ruta, { method: 'GET', useAuth: true, responseType: 'raw' }) as Response;
  if (!respuesta.ok || !respuesta.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Respuesta de diagnóstico inválida.');
  }
  const url = URL.createObjectURL(await respuesta.blob());
  try {
    const enlace = document.createElement('a');
    enlace.download = 'diagnostico-accesos.json';
    enlace.href = url;
    enlace.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
