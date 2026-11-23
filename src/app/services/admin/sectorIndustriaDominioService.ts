/**
 * @module Casos de uso del sector empresarial.
 * Selecciona el registro por jerarquía, adapta respuestas y valida permisos antes de escribir.
 * El hook conserva estado, confirmaciones y feedback. La autorización definitiva pertenece al backend.
 */
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';
import * as api from './sectorIndustriaEmpresaService';

export interface SectorEmpresa {
    _id?: string;
    iud?: string;
    sector_empresarial: string;
    numero_empleados: number;
    estado: boolean;
    usuCreacion?: string;
    fechaCreacion?: string;
    createdAt?: string;
    esPropio?: boolean;
    perteneceJerarquia?: boolean;
    puedeModificar?: boolean;
    puedeEliminar?: boolean;
}

export interface SectorEmpresaForm { sector_empresarial: string; numero_empleados: string }

/** Un permiso explícito prevalece sobre el fallback de propiedad de los registros legacy. */
export function permisosSector(sector: SectorEmpresa) {
    return {
        modificar: sector.puedeModificar ?? sector.esPropio !== false,
        eliminar: sector.puedeEliminar ?? sector.esPropio !== false,
    };
}

/** Prefiere el registro directo; en listados, jerarquía antes que propiedad. */
export function seleccionarSectorExistente(data: { sector?: SectorEmpresa; sectores?: SectorEmpresa[] } | null | undefined): SectorEmpresa | null {
    if (data?.sector) return data.sector;
    if (!Array.isArray(data?.sectores)) return null;
    return data.sectores.find(sector => sector.perteneceJerarquia) || data.sectores.find(sector => sector.esPropio) || null;
}

/** Consulta el sector editable usando los formatos de respuesta ya soportados. */
export async function cargarSectorExistente() {
    return seleccionarSectorExistente(await api.getConfiguracionListarSectoresSociedades());
}

/** Conserva las variantes sectores, data y array directo del catálogo corporativo. */
export async function cargarPerfilesSector() {
    const data = await api.getConfiguracionListarSectoresSociedades();
    if (Array.isArray(data?.sectores)) return data.sectores;
    if (Array.isArray(data?.data)) return data.data;
    return Array.isArray(data) ? data : [];
}

/** Prepara el borrador de edición después de comprobar el permiso del registro. */
export function prepararEdicionSector(sector: SectorEmpresa): SectorEmpresaForm {
    if (!permisosSector(sector).modificar) throw new Error('No tienes permiso para modificar este sector');
    return { sector_empresarial: sector.sector_empresarial, numero_empleados: String(sector.numero_empleados) };
}

/** Convierte empleados a número y conserva POST/PUT según el modo de edición. */
export async function guardarSectorEmpresa(form: SectorEmpresaForm, editando: boolean, sector: SectorEmpresa | null) {
    const payload = { sector_empresarial: form.sector_empresarial.trim(), numero_empleados: Number(form.numero_empleados) };
    if (editando && sector) {
        if (!permisosSector(sector).modificar) throw new Error('No tienes permiso para modificar este sector');
        const id = resolveApiEntityId(sector);
        if (!id) throw new Error('No se encontró el ID del sector');
        await api.putConfiguracionParametrizacionSectorIndustriaEmpresa(id, payload);
        return 'actualizado' as const;
    }
    await api.postConfiguracionParametrizacionSectorIndustriaEmpresa(payload);
    return 'registrado' as const;
}

/** Baja lógica de un registro confirmado; bloquea permisos denegados e ids ausentes antes del HTTP. */
export async function eliminarSectorEmpresa(sector: SectorEmpresa) {
    if (!permisosSector(sector).eliminar) throw new Error('No tienes permiso para eliminar este sector');
    const id = resolveApiEntityId(sector);
    if (!id) throw new Error('No se encontró el ID del sector');
    return api.deleteConfiguracionParametrizacionSectorIndustriaEmpresa(id);
}
