/**
 * Adaptador HTTP de «Consultar adquirente DIAN». El tenant, el ambiente y el certificado los resuelve el backend con el JWT.
 * Endpoint: POST /api/billing/facturas-servicios/adquirente-dian — `{ ok, data }` (el documento va en el cuerpo, no en la URL).
 * Sin caché: los datos personales no se guardan en el navegador.
 * EN: HTTP adapter of the DIAN acquirer lookup.
 */
import { apiFetch } from '@/app/services/api';
import type { ResultadoAdquirenteDian } from '@/app/utils/facturacion/adquirenteDian';

export async function consultarAdquirenteDian(tipoDocumento: string, numeroDocumento: string, signal?: AbortSignal): Promise<ResultadoAdquirenteDian> {
  const r = await apiFetch('/api/billing/facturas-servicios/adquirente-dian', { method: 'POST', body: { tipoDocumento, numeroDocumento }, signal });
  return r?.data as ResultadoAdquirenteDian;
}
