/**
 * Normalización y cobertura de hosts del frontend (espejo reducido de server-mabs/src/helpers/http/dominioNormalizer.js).
 * Funciones puras, sin red ni dependencias: las usa la guardia de hosts salientes del cliente HTTP único.
 * EN: Pure host normalization/coverage helpers for the frontend host guard.
 */
export interface DominioNormalizado {
    protocolo: string | null;
    hostname: string;
    puerto: string | null;
    comodin: boolean;
}

const PUERTOS_POR_DEFECTO: Record<string, string> = { http: '80', https: '443', ws: '80', wss: '443' };
const HOSTNAME_VALIDO = /^(\*\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/;

/** Normaliza una URL, origen o host; devuelve null si no es interpretable o trae credenciales. EN: Normalizes a URL/origin/host or returns null. */
export const normalizarDominio = (valor: unknown): DominioNormalizado | null => {
    let texto = String(valor ?? '').trim().toLowerCase();
    if (!texto) return null;
    let protocolo: string | null = null;
    const conProtocolo = texto.match(/^([a-z][a-z0-9+.-]*):\/\/(.*)$/);
    if (conProtocolo) {
        protocolo = conProtocolo[1];
        texto = conProtocolo[2];
    } else if (texto.startsWith('//')) {
        texto = texto.slice(2);
    }
    texto = texto.split(/[/?#]/, 1)[0];
    if (!texto || texto.includes('@')) return null;
    let hostname = texto;
    let puerto: string | null = null;
    const conPuerto = texto.match(/^(.*):(\d{1,5})$/);
    if (conPuerto) {
        hostname = conPuerto[1];
        puerto = conPuerto[2];
    } else if (texto.includes(':')) {
        return null;
    }
    hostname = hostname.replace(/\.$/, '');
    if (!HOSTNAME_VALIDO.test(hostname)) return null;
    if (puerto && protocolo && PUERTOS_POR_DEFECTO[protocolo] === puerto) puerto = null;
    return { protocolo, hostname, puerto, comodin: hostname.startsWith('*.') };
};

/** ¿El destino está cubierto por el host permitido? (hostname exacto o `*.base`, protocolo y puerto). EN: Whether the destination is covered by the allowed host. */
export const hostCubreDestino = (permitido: string, destinoUrl: string): boolean => {
    const reg = normalizarDominio(permitido);
    const dst = normalizarDominio(destinoUrl);
    if (!reg || !dst || dst.comodin) return false;
    if (reg.comodin) {
        if (!dst.hostname.endsWith(`.${reg.hostname.slice(2)}`)) return false;
    } else if (reg.hostname !== dst.hostname) {
        return false;
    }
    if (reg.protocolo && dst.protocolo && reg.protocolo !== dst.protocolo) return false;
    if (reg.protocolo && !dst.protocolo) return false;
    const puertoDestino = dst.puerto ?? (dst.protocolo ? PUERTOS_POR_DEFECTO[dst.protocolo] ?? null : null);
    if (reg.puerto === null) return dst.puerto === null;
    return reg.puerto === puertoDestino;
};
