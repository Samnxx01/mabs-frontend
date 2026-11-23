/**
 * Servicio de consulta de la documentación de colecciones MongoDB.
 *
 * Consume la API `/api/docs-models` del backend, que expone la colección
 * `docsModels` (sincronizada automáticamente desde
 * `server-mabs/docs/documentacion-colecciones.html`).
 *
 * Toda la comunicación HTTP del módulo pasa por aquí: los componentes no deben
 * llamar a `apiFetch` directamente.
 */
import { apiFetch } from './api';

/** Campo de una colección documentada. */
export interface DocsCampo {
    nombre: string;
    tipo: string;
    /** Modelo al que apunta (si es ObjectId con `ref`). */
    referencia: string | null;
    /** Nota extraída del HTML. */
    nota: string;
    /** Uso funcional editable a mano. */
    uso: string;
}

/** Modelo/colección documentado (una fila de `docsModels`). */
export interface DocsModelItem {
    _id: string;
    /** Ruta relativa del modelo, ej. `carrito/carrito.js`. */
    archivo: string;
    /** Nombre del modelo Mongoose. */
    modelo: string;
    /** Nombre real de la colección en MongoDB. */
    coleccion: string;
    modulo: string;
    moduloTitulo: string;
    moduloDescripcion: string;
    descripcion: string;
    /** Uso funcional de la colección (editable). */
    uso: string;
    /** Solo viene con `campos: true` o en el detalle. */
    campos?: DocsCampo[];
    totalCampos: number;
    sincronizadoEn: string;
}

/** Respuesta paginada del listado. */
export interface DocsModelsListado {
    ok: boolean;
    total: number;
    pagina: number;
    limite: number;
    items: DocsModelItem[];
}

/** Resumen de un módulo. */
export interface DocsModulo {
    modulo: string;
    titulo: string;
    descripcion: string;
    modelos: number;
    campos: number;
}

/** Colección que contiene un campo buscado. */
export interface DocsCampoEncontrado {
    modelo: string;
    coleccion: string;
    modulo: string;
    archivo: string;
    campos: DocsCampo[];
}

/** Estado del watcher del HTML en el backend. */
export interface DocsWatcherEstado {
    activo: boolean;
    enCurso: boolean;
    ultimaEjecucion: string | null;
    ultimoResultado: {
        total: number;
        insertados: number;
        modificados: number;
        eliminados: number;
        sinCambios: number;
    } | null;
    ultimoError: string | null;
}

/** Filtros del listado. */
export interface DocsModelsFiltros {
    modulo?: string;
    q?: string;
    pagina?: number;
    limite?: number;
    /** Incluir el detalle de campos en cada ítem. */
    campos?: boolean;
}

const BASE = '/api/docs-models';

/** Lista modelos documentados con filtros y paginación. */
export const listarDocsModels = (filtros: DocsModelsFiltros = {}): Promise<DocsModelsListado> => {
    const params = new URLSearchParams();
    if (filtros.modulo) params.set('modulo', filtros.modulo);
    if (filtros.q) params.set('q', filtros.q);
    if (filtros.pagina) params.set('pagina', String(filtros.pagina));
    if (filtros.limite) params.set('limite', String(filtros.limite));
    if (filtros.campos) params.set('campos', 'true');
    const qs = params.toString();
    return apiFetch(`${BASE}${qs ? `?${qs}` : ''}`, { method: 'GET' });
};

/** Módulos con su conteo de modelos y campos. */
export const listarDocsModulos = async (): Promise<DocsModulo[]> => {
    const res = await apiFetch(`${BASE}/modulos`, { method: 'GET' });
    return res?.data ?? [];
};

/** Busca un campo (coincidencia parcial, mín. 2 caracteres) en todas las colecciones. */
export const buscarDocsCampo = async (q: string): Promise<DocsCampoEncontrado[]> => {
    const res = await apiFetch(`${BASE}/campos?q=${encodeURIComponent(q)}`, { method: 'GET' });
    return res?.data ?? [];
};

/** Detalle completo de un modelo por nombre de modelo, colección o archivo. */
export const obtenerDocsModel = async (nombre: string): Promise<DocsModelItem> => {
    const res = await apiFetch(`${BASE}/${encodeURIComponent(nombre)}`, { method: 'GET' });
    return res.data;
};

/** Estado del watcher del backend. */
export const obtenerEstadoDocsWatcher = async (): Promise<DocsWatcherEstado> => {
    const res = await apiFetch(`${BASE}/estado`, { method: 'GET' });
    return res.data;
};

/** Fuerza la sincronización HTML → `docsModels`. */
export const sincronizarDocsModels = async (): Promise<NonNullable<DocsWatcherEstado['ultimoResultado']>> => {
    const res = await apiFetch(`${BASE}/sincronizar`, { method: 'POST' });
    return res.data;
};

/**
 * Edita el uso de una colección y/o de sus campos.
 * @param nombre modelo, colección o archivo
 * @param payload `uso` de la colección y/o mapa `campo → uso`
 */
export const actualizarUsoDocsModel = async (
    nombre: string,
    payload: { uso?: string; campos?: Record<string, string> },
): Promise<DocsModelItem> => {
    const res = await apiFetch(`${BASE}/${encodeURIComponent(nombre)}/uso`, { method: 'PATCH', body: payload });
    return res.data;
};
