import type { GobernanzaModuloConfig } from '@/app/config/gobernanza/support/gobernanzaModuloConfig';

/** Config del módulo con los datos propios de la pestaña (formulario, ruta de menú y ruta) cuando los trae. */
export const configDeAccion = <C extends { formularioComponent?: unknown; menuPath?: unknown; rutaId?: unknown }>(
    config: C,
    accion: Partial<Pick<C, 'formularioComponent' | 'menuPath' | 'rutaId'>> | null | undefined,
): C => ({
    ...config,
    formularioComponent: accion?.formularioComponent ?? config.formularioComponent,
    menuPath: accion?.menuPath ?? config.menuPath,
    rutaId: accion?.rutaId ?? config.rutaId,
});

/** Una acción de la cuadrícula solo está disponible si además la permite el alcance del actor. */
export const aplicarAlcanceAAcciones = <T extends { id: string; disponible: boolean }>(
    items: T[],
    disponiblePorId: Record<string, boolean>,
): T[] => items.map((item) => ({ ...item, disponible: item.disponible && (disponiblePorId[item.id] ?? true) }));

/** Explica por qué el módulo no tiene ninguna acción que mostrar. */
export const mensajeSinAcciones = (datos: {
    menuError: string | null | undefined;
    menuDesdeApi: boolean;
    menuConfigCount: number | null | undefined;
    sinMenuAcciones: boolean;
    section: GobernanzaModuloConfig['section'];
    label: string;
}): string => {
    if (datos.menuError) return `No se pudo cargar el menú: ${datos.menuError}`;
    if (datos.menuDesdeApi && datos.menuConfigCount === 0) {
        return `GET operativo respondió 0 configs para section «${datos.section}». Verifica section=gobernanza-global, estado=true y acciones[] en gobernanzaModuloConfigs.`;
    }
    if (datos.menuDesdeApi && datos.sinMenuAcciones) {
        return `No hay formularios publicados en gobernanzaModuloConfigs para «${datos.label}».`;
    }
    return `No hay acciones disponibles para «${datos.label}».`;
};
