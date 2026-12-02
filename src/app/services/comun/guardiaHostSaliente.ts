/**
 * Guardia de hosts salientes del cliente HTTP único (axiosClient).
 * Qué hace: antes de cada petición a un host que NO es la API propia, comprueba que esté en la lista de hosts permitidos que
 * publica el backend (GET /api/seguridad/dominios-permitidos). Si no lo está, la petición se rechaza ANTES de salir.
 * Por qué: el frontend no debe poder llamar a dominios no parametrizados en `apisdominios` (URLs quemadas, inyección de URLs).
 * Fail-open deliberado: si la lista aún no se puede obtener, o llega vacía (el backend todavía no sembró las integraciones),
 * se permite y se avisa una vez en consola; así un fallo del catálogo no deja sin pagos ni sesión a los usuarios.
 * Este módulo es puro (sin importar api.ts, para no crear ciclos): el proveedor de la lista se registra desde dominiosPermitidosService.
 * EN: Outbound host guard for the single HTTP client; rejects disallowed hosts before the request leaves the browser.
 */
import { hostCubreDestino, normalizarDominio } from './dominioHost';

/** Error tipado de host no permitido (se lanza antes de enviar la petición). EN: Typed error for a disallowed host. */
export class HostNoPermitidoError extends Error {
    readonly code = 'DOMINIO_NO_PERMITIDO';
    readonly host: string;
    constructor(host: string) {
        super(`El host "${host}" no está en la lista de dominios permitidos.`);
        this.name = 'HostNoPermitidoError';
        this.host = host;
    }
}

type ProveedorHosts = () => Promise<string[] | null>;
let proveedor: ProveedorHosts | null = null;
let avisado = false;

/** Registra quién entrega la lista de hosts permitidos (la cachea y refresca dominiosPermitidosService). EN: Registers the allowed-hosts provider. */
export const registrarProveedorHostsPermitidos = (fn: ProveedorHosts | null): void => {
    proveedor = fn;
    avisado = false;
};

/** true si la URL es relativa (API propia vía proxy) o apunta al origen de la API / del propio sitio. EN: Whether the URL is the own API/site. */
export const esUrlPropia = (url: string, origenesPropios: string[]): boolean => {
    const texto = String(url || '').trim();
    if (!texto || (texto.startsWith('/') && !texto.startsWith('//'))) return true;
    if (!/^([a-z][a-z0-9+.-]*:)?\/\//i.test(texto)) return true;
    return origenesPropios.filter(Boolean).some((origen) => hostCubreDestino(origen, texto));
};

/**
 * Valida el host de una petición saliente. Lanza HostNoPermitidoError si el catálogo cargado no lo incluye.
 * EN: Validates the host of an outbound request; throws HostNoPermitidoError when the loaded catalog excludes it.
 */
export const validarHostSaliente = async (url: string, origenesPropios: string[] = []): Promise<void> => {
    if (esUrlPropia(url, origenesPropios) || !proveedor) return;
    const destino = normalizarDominio(url);
    if (!destino) throw new HostNoPermitidoError(String(url).slice(0, 80));
    let hosts: string[] | null = null;
    try {
        hosts = await proveedor();
    } catch {
        hosts = null;
    }
    if (!hosts || hosts.length === 0) {
        if (!avisado) {
            avisado = true;
            console.warn('[dominios] Lista de hosts permitidos no disponible; se permite el host saliente (fail-open).');
        }
        return;
    }
    if (!hosts.some((permitido) => hostCubreDestino(permitido, url))) {
        throw new HostNoPermitidoError(destino.hostname);
    }
};
