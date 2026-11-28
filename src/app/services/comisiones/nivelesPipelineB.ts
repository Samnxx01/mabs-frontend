/**
 * Reglas puras de los niveles de comisión por origen (Pipeline B / árbol de referidos).
 * Movidas tal cual desde DashboardVenta y ComisionArbolProductoModal (componentes sin lógica, §12.1).
 */
import type { PipelineBLevel, PipelineBOriginConfig } from '@/app/services/dashboardVentaService';

/** Nivel en edición: los valores se guardan como texto mientras el usuario escribe. */
export type EditableLevel = {
    key: string;
    gen: string;
    percent: string;
};

/** Crea una fila editable con clave propia a partir de un nivel (o vacía). */
export const makeLevel = (level?: Partial<PipelineBLevel>): EditableLevel => ({
    key: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    gen: String(level?.gen ?? ''),
    percent: String(level?.percent ?? ''),
});

/** Niveles válidos para guardar: generación > 0 y porcentaje numérico, ordenados por generación. */
export const normalizeLevels = (levels: EditableLevel[]): PipelineBLevel[] =>
    levels
        .map((level) => ({
            gen: Number(level.gen),
            percent: Number(level.percent),
        }))
        .filter((level) => Number.isFinite(level.gen) && level.gen > 0 && Number.isFinite(level.percent))
        .sort((a, b) => a.gen - b.gen);

/** Vista del árbol: niveles válidos de la generación más lejana a la más cercana. */
export const nivelesVistaArbol = (levels: EditableLevel[]): PipelineBLevel[] => {
    const normalized = normalizeLevels(levels);
    return [...normalized].sort((a, b) => b.gen - a.gen);
};

/** Siguiente generación a agregar en el árbol: máxima existente + 1 (1 si no hay filas). */
export const siguienteGeneracion = (levels: EditableLevel[]): number =>
    levels.length
        ? Math.max(...levels.map((level) => Number(level.gen) || 0)) + 1
        : 1;

/** Copia de las filas con un campo cambiado en la fila indicada. */
export const actualizarNivel = (
    levels: EditableLevel[],
    key: string,
    field: 'gen' | 'percent',
    value: string,
): EditableLevel[] => levels.map((level) => (
    level.key === key ? { ...level, [field]: value } : level
));

/** Identificador de la configuración guardada (cadena vacía si no trae ninguno). */
export const idConfiguracion = (config: PipelineBOriginConfig): string => String(config._id || config.iud || '');

/** Índice de configuraciones por origen. */
export const mapaConfiguraciones = (configs: PipelineBOriginConfig[]): Map<string, PipelineBOriginConfig> => {
    const map = new Map<string, PipelineBOriginConfig>();
    configs.forEach((config) => {
        map.set(String(config.originId), config);
    });
    return map;
};

/** Cifras de las tarjetas del tablero: productos, configurados, pendientes y niveles activos. */
export const resumenPipelineB = (configs: PipelineBOriginConfig[], totalProductos: number, configurados: number) => {
    const pendientes = Math.max(totalProductos - configurados, 0);
    const nivelesActivos = configs.reduce((acc, config) => acc + config.levels.length, 0);

    return { totalProductos, configurados, pendientes, nivelesActivos };
};
