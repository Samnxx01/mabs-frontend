import { apiFetch } from './api';
import { comoLista, leerProp } from '@/app/services/comun/objetoAbierto';

// ─── Perfil corporativo: catálogos y alta ─────────────────────────────────────

/** Catálogos necesarios para crear un perfil corporativo. */
export interface CatalogosPerfilCorporativo {
    representantes: Array<Record<string, unknown>>;
    tiposSociedad: Array<Record<string, unknown>>;
    direcciones: Array<Record<string, unknown>>;
}

/** Carga en paralelo representantes, tipos de sociedad y direcciones corporativas. */
export const cargarCatalogosPerfilCorporativo = async (): Promise<CatalogosPerfilCorporativo> => {
    const [repsRes, socRes, dirRes]: unknown[] = await Promise.all([
        apiFetch('/api/config/listar/represente/empresarial', { method: 'GET' }),
        apiFetch('/api/configuracion/listar/usuario/sociedades', { method: 'GET' }),
        apiFetch('/api/config/parametrizacion/direccion/coporativa', { method: 'GET' }),
    ]);
    return {
        representantes: (leerProp(repsRes, 'representantes') || []) as CatalogosPerfilCorporativo['representantes'],
        tiposSociedad: comoLista(leerProp(socRes, 'sociedades')) as CatalogosPerfilCorporativo['tiposSociedad'],
        direcciones: (leerProp(dirRes, 'direcciones') || []) as CatalogosPerfilCorporativo['direcciones'],
    };
};

/** Resultado del alta de perfil corporativo según el servidor (`ok` y mensaje para el usuario). */
export interface CrearPerfilCorporativoResultado {
    ok: boolean;
    msg?: string;
}

/** Crea el perfil corporativo; `ok` y `msg` reflejan la respuesta del servidor. */
export const crearPerfilCorporativo = async (body: Record<string, unknown>): Promise<CrearPerfilCorporativoResultado> => {
    const res: { ok?: unknown; msg?: string } | null = await apiFetch('/api/configuracion/parametrizacion/corporativo/perfil', { method: 'POST', body });
    return { ok: Boolean(res?.ok), msg: res?.msg };
};
