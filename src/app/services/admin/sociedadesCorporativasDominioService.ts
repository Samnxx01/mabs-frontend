/**
 * @module Casos de uso de sociedades corporativas.
 * Resuelve catálogos, permisos de edición, formularios y persistencia.
 * No administra React, confirmaciones ni notificaciones. El backend autoriza cada operación.
 */
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';
import * as api from './sociedadesCorporativasService';

export interface TipoSociedadCatalogo {
    iud?: string;
    _id?: string;
    nombre_sociedad?: string;
    tipo_sociedad?: string;
}

export interface SociedadUsuario {
    iud?: string;
    _id?: string;
    nombre_sociedad: string;
    tipo_sociedad: TipoSociedadCatalogo | string;
    estado?: boolean;
    esPropio?: boolean;
    perteneceJerarquia?: boolean;
    puedeModificar?: boolean;
    puedeEliminar?: boolean;
}

export interface SociedadForm { nombre_sociedad: string; tipo_sociedad: string }

/** Mantiene el fallback legacy; un permiso explícito false siempre prevalece. */
export function permisosSociedad(sociedad: SociedadUsuario) {
    return {
        modificar: sociedad.puedeModificar ?? sociedad.esPropio !== false,
        eliminar: sociedad.puedeEliminar ?? sociedad.esPropio !== false,
    };
}

/** Consulta ambos catálogos en paralelo y entrega listas para presentación. */
export async function cargarSociedadesCorporativas(): Promise<{ tiposSociedad: TipoSociedadCatalogo[]; sociedades: SociedadUsuario[] }> {
    const [catalogo, registros] = await Promise.all([
        api.getConfiguracionListarCoporativoSociedades(), api.getConfiguracionListarUsuarioSociedades(),
    ]);
    return {
        tiposSociedad: Array.isArray(catalogo?.data) ? catalogo.data : [],
        sociedades: Array.isArray(registros?.sociedades) ? registros.sociedades : [],
    };
}

/** Construye un borrador autorizado y resuelve identificadores públicos o legacy. */
export function prepararEdicionSociedad(sociedad: SociedadUsuario) {
    if (!permisosSociedad(sociedad).modificar) throw new Error('No tienes permiso para modificar esta sociedad');
    return {
        id: resolveApiEntityId(sociedad),
        form: { nombre_sociedad: sociedad.nombre_sociedad || '', tipo_sociedad: resolveApiEntityId(sociedad.tipo_sociedad) },
    };
}

/** Valida antes del HTTP; conserva los contratos POST/PUT del adaptador existente. */
export async function guardarSociedadCorporativa(id: string, form: SociedadForm) {
    if (!form.nombre_sociedad.trim() || !form.tipo_sociedad) throw new Error('Completa el nombre y el tipo de sociedad');
    return api.getConfiguracionParametrizacionUsuTiposociedad(id, form);
}

/** Comprueba permiso antes de presentar la confirmación visual. */
export function identificarBajaSociedad(sociedad: SociedadUsuario) {
    if (!permisosSociedad(sociedad).eliminar) throw new Error('No tienes permiso para eliminar esta sociedad');
    return resolveApiEntityId(sociedad);
}

/** Ejecuta una baja confirmada y vuelve a comprobar el permiso antes de escribir. */
export async function eliminarSociedadCorporativa(sociedad: SociedadUsuario) {
    const id = identificarBajaSociedad(sociedad);
    if (!id) throw new Error('No se encontró el ID de la sociedad');
    return api.deleteConfiguracionParametrizacionUsuTiposociedad(id);
}

/** Resuelve el nombre del tipo tanto para relaciones pobladas como para ids de catálogo. */
export function etiquetaTipoSociedad(sociedad: SociedadUsuario, catalogo: TipoSociedadCatalogo[]) {
    const tipo = typeof sociedad.tipo_sociedad === 'object' ? sociedad.tipo_sociedad
        : catalogo.find(item => resolveApiEntityId(item) === sociedad.tipo_sociedad);
    return tipo?.tipo_sociedad || tipo?.nombre_sociedad || '-';
}
