/**
 * @module
 * Conteos y agrupaciones de las pantallas de gobernanza y políticas, movidos tal cual desde los componentes.
 * Funciones puras.
 */

/** Usuarios incluidos en la vista previa de alcances de una regla DIOS. */
export const totalUsuariosAlcances = (alcances: Array<{ usuariosIds?: unknown[] | null }>): number =>
    alcances.reduce(
        (acc, a) => acc + (a.usuariosIds?.length ?? 0),
        0,
    );

/** Rutas que faltan por agregar sumando todos los contextos de la sincronización. */
export const rutasPendientesSincronizar = (rows: Array<{ rutasNoAgregadasTotal?: unknown } | null | undefined>): number =>
    rows.reduce((acc: number, r) => acc + Number(r?.rutasNoAgregadasTotal || 0), 0);

/** Formularios sumados de todos los módulos. */
export const contarFormularios = <M>(modulos: M[], formulariosDe: (modulo: M) => unknown[]): number =>
    modulos.reduce(
        (acc, m) => acc + formulariosDe(m).length,
        0,
    );

/** Formularios de los módulos que ya están marcados. */
export const contarFormulariosMarcados = <M, F>(
    modulos: M[],
    formulariosDe: (modulo: M) => F[],
    idDe: (formulario: F) => string,
    marcados: Set<string>,
): number =>
    modulos.reduce(
        (acc, m) =>
            acc +
            formulariosDe(m).filter((f) => marcados.has(idDe(f))).length,
        0,
    );

/**
 * Cifras "marcadas/total" de una suite o módulo: mandan las del catálogo de vistas si trae alguna;
 * si no, las contadas en el árbol de rutas.
 */
export const preferirConteoCatalogo = (
    catalogo: { total: number; parametrizadas: number },
    parametrizadasArbol: number,
    totalArbol: number,
): { parametrizadas: number; total: number } => ({
    parametrizadas: catalogo.total > 0 ? catalogo.parametrizadas : parametrizadasArbol,
    total: catalogo.total > 0 ? catalogo.total : totalArbol,
});

/** Vistas y acciones que se insertarán: todo el catálogo cruzado, o lo elegido fila por fila. */
export const conteoPermisosInsertar = (
    todasLasVistasYAcciones: boolean,
    totalVistasCatalogo: number,
    totalAccionesCatalogo: number,
    rows: Array<{ vistaId?: unknown; accionId: unknown[] | string }>,
): { vistas: number; acciones: number } => ({
    vistas: todasLasVistasYAcciones
        ? totalVistasCatalogo
        : rows.filter((r) => r.vistaId).length,
    acciones: todasLasVistasYAcciones
        ? totalVistasCatalogo * totalAccionesCatalogo
        : rows.reduce((acc, row) => acc + row.accionId.length, 0),
});

/** Reglas visibles (opcionalmente solo activas) con el total de vistas y acciones que suman. */
export const resumenReglasDios = <R extends { estado?: boolean | null; recurso?: unknown[] | null; accionesUsu?: unknown[] | null }>(
    reglas: R[],
    soloActivas: boolean,
) => {
    const reglasFiltradas = soloActivas ? reglas.filter((r) => r.estado !== false) : reglas;
    return {
        reglasFiltradas,
        totalVistas: reglasFiltradas.reduce((acc, r) => acc + (r.recurso?.length ?? 0), 0),
        totalAcciones: reglasFiltradas.reduce((acc, r) => acc + (r.accionesUsu?.length ?? 0), 0),
        hayDesactivadas: reglas.some((r) => r.estado === false),
    };
};

/** Tenants separados entre los que permiten manipular reglas DIOS y los bloqueados. */
export const separarTenantsDios = <T extends { puedeManipularDios?: boolean | null }>(tenants: T[]) => ({
    tenantsManipulables: tenants.filter((t) => t.puedeManipularDios),
    tenantsBloqueados: tenants.filter((t) => !t.puedeManipularDios),
});

/** Motores de evento agrupados por pipeline, en el orden en que aparecen. */
export const agruparPorPipeline = <T extends { pipeline?: string | null }>(items: T[]): Array<[string, T[]]> =>
    Array.from(
        items.reduce((map, item) => {
            const key = item.pipeline || 'SIN_PIPELINE';
            if (!map.has(key)) map.set(key, []);
            map.get(key)!.push(item);
            return map;
        }, new Map<string, T[]>()),
    );

/** Cuántos usuarios de la lista están en línea (se reconocen por id o por correo). */
export const contarUsuariosEnLinea = <U extends { correo?: unknown }>(
    usuarios: U[],
    clavesEnLinea: { has: (clave: string) => boolean },
    idPublicoDe: (usuario: U) => string,
): number =>
    usuarios.reduce((total, usuario) => {
        const id = idPublicoDe(usuario).trim().toLowerCase();
        const correo = String(usuario.correo || '').trim().toLowerCase();
        return total + (clavesEnLinea.has(id) || clavesEnLinea.has(correo) ? 1 : 0);
    }, 0);
