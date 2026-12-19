import { axiosClient } from '@/app/services/api';

/** Adaptador HTTP del pago; conserva rutas, cabeceras y respuesta del contrato existente. */
export function enviarCompraMembresia({ apiBaseUrl, compraConSesion, token, payload, headers }: {
  apiBaseUrl: string;
  compraConSesion: boolean;
  token: string;
  payload: Record<string, unknown>;
  headers: Record<string, string>;
}) {
  return axiosClient.post(
    `${apiBaseUrl}/membresia/seguridad/crear/${compraConSesion ? 'mi-membresia' : 'crearmembresia'}/${token}`,
    payload,
    { headers, validateStatus: () => true },
  );
}
