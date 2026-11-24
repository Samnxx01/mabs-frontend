/**
 * URLs base de las integraciones externas que el NAVEGADOR consume directamente (todo lo demás pasa por la API propia).
 * Es el único lugar del frontend donde viven estas URLs: ningún hook ni componente las lleva escritas.
 * Cada host debe estar dado de alta en `apisdominios` del backend con etiqueta `INTEGRACION-<NOMBRE>-FRONTEND`
 * (lo hace scripts/seedApisDominiosIntegraciones.js); el cliente HTTP único los valida contra GET /api/seguridad/dominios-permitidos.
 * Se pueden sobreescribir por entorno (VITE_WOMPI_API_URL, VITE_DOLARAPI_URL).
 * EN: Base URLs of the external integrations the browser calls directly; single source in the frontend.
 */
const sinBarraFinal = (valor: string): string => valor.replace(/\/+$/, '');
const env = import.meta.env as Record<string, string | undefined>;

/** API de Wompi (tokenización de tarjetas con la llave pública). EN: Wompi API base (card tokenization). */
export const WOMPI_API_BASE_URL = sinBarraFinal(env.VITE_WOMPI_API_URL || 'https://production.wompi.co/v1');
/** DolarApi Colombia (TRM y cotización USD). EN: DolarApi Colombia base (TRM and USD quote). */
export const DOLARAPI_BASE_URL = sinBarraFinal(env.VITE_DOLARAPI_URL || 'https://co.dolarapi.com');
