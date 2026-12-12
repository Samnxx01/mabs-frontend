import { apiFetch } from './api';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import { encodePublicIdForPath } from '@/app/utils/entityPublicId';

// ─── Dominios (APIs de dominio del tenant) ────────────────────────────────────

/** Datos requeridos para crear un dominio. */
export interface CrearDominioData {
    etiquetas: string;
    proovedor: string;
    dominio: string;
}

/** Datos editables de un dominio: etiqueta, proveedor y módulos con bypass. */
export interface ActualizarDominioData {
    etiquetas: string;
    proovedor: string;
    /** Valor del registro; admite varios separados por coma. */
    dominio?: string;
    estadoDominio?: boolean;
    bypassDominios: string[];
}

const RUTA_DOMINIO = '/api/seguridad/dominio';

const esDominiosNoEncontrados = (err: unknown): boolean =>
    leerProp(err, 'status') === 404 || String(leerProp(err, 'message') || '').includes('No se encontraron');

/**
 * Lista dominios. Sin `incluirDesactivados` solo trae los activos.
 * Una respuesta "no se encontraron dominios" (404) se devuelve como lista vacía.
 */
export const listarDominios = async (incluirDesactivados = false): Promise<unknown[]> => {
    try {
        const query = incluirDesactivados ? '' : '?estadoDominio=true';
        const res: unknown = await apiFetch(`/api/seguridad/listar/dominios${query}`, { method: 'GET' });
        const data = leerProp(res, 'data');
        return Array.isArray(data) ? data : [];
    } catch (err) {
        if (esDominiosNoEncontrados(err)) return [];
        throw err;
    }
};

/**
 * Crea un dominio (API de dominio) para el tenant.
 *
 * @param data - Etiqueta, proveedor y dominio del nuevo registro.
 *
 * @returns Promesa que se resuelve al crearse.
 */
export const crearDominio = async (data: CrearDominioData): Promise<void> => {
    await apiFetch(RUTA_DOMINIO, { method: 'POST', body: { ...data } });
};

/** SUPER_ADMIN elimina; el resto desactiva (el backend decide según el rol). */
export const eliminarDominio = async (id: unknown): Promise<void> => {
    await apiFetch(`${RUTA_DOMINIO}/${encodePublicIdForPath(id)}`, { method: 'DELETE' });
};

/** Sincroniza el dominio con la URL de producción. */
export const sincronizarDominio = async (id: unknown): Promise<void> => {
    await apiFetch(`${RUTA_DOMINIO}/${encodePublicIdForPath(id)}`, { method: 'PUT' });
};

/**
 * Actualiza etiqueta, proveedor y módulos con bypass de un dominio.
 *
 * @param id - Identificador público del dominio.
 * @param data - Etiqueta, proveedor y lista de módulos con bypass (en mayúsculas).
 *
 * @returns Promesa que se resuelve al guardarse.
 */
export const actualizarDominio = async (id: unknown, data: ActualizarDominioData): Promise<void> => {
    await apiFetch(`${RUTA_DOMINIO}/${encodePublicIdForPath(id)}`, { method: 'PATCH', body: { ...data } });
};
