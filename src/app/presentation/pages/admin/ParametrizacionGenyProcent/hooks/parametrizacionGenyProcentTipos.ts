import { adminEntityId } from '@/app/utils/adminEntityId';

/** Tipos, constantes y utilidades de ParametrizacionGenyProcent, separados del componente y de su hook. */
export interface NivelGeneracion {
    iud: string;
    _id?: string;
    id?: string;
    NombreLevel: string;
    GeneracionLevel: number;
    porcentaje: number; // stored as decimal: 0.25 = 25%
}


export const normalizeNivelGeneracion = (row: NivelGeneracion): NivelGeneracion => {
    const id = adminEntityId(row);
    return id ? { ...row, iud: id } : row;
};


export interface EditarForm {
    NombreLevel: string;
    porcentaje: string; // input as human-readable %, e.g. "25"
}

// ─── Constants ────────────────────────────────────────────────────────────────


export const INITIAL_EDITAR: EditarForm = { NombreLevel: '', porcentaje: '' };

// El texto usa siempre `text-foreground` (COLOR_TEXT de la paleta): success/info/warning son colores de
// FONDO de la paleta, y como texto sobre su propio tinte quedaban ilegibles con paletas personalizadas.

export const GEN_BADGE: Record<number, string> = {
    0: 'bg-muted text-foreground border border-foreground/20',
    1: 'bg-success/40 text-foreground border border-foreground/20',
    2: 'bg-info/60 text-foreground border border-foreground/20',
    3: 'bg-warning/50 text-foreground border border-foreground/20',
    4: 'bg-secondary/60 text-foreground border border-foreground/20',
};


export const GEN_DOT: Record<number, string> = {
    0: 'bg-muted-foreground',
    1: 'bg-success',
    2: 'bg-info',
    3: 'bg-info',
    4: 'bg-warning',
};


export const GEN_ROL: Record<number, string> = {
    0: 'Ra\u00edz',
    1: 'Referidor directo',
    2: 'Nivel 2',
    3: 'Nivel 3',
    4: 'Nivel 4 · máximo',
};


export const fmtPct = (p: number) => {
    const v = p * 100;
    return `${v % 1 === 0 ? v : v.toFixed(1)}%`;
};

// ─── Component ────────────────────────────────────────────────────────────────


import type { AlcanceMultinivel } from '@/app/services/admin/alcanceTenantsMultinivelUtil';
export type { AlcanceMultinivel };


export interface Props {
    /** 'SUPER_ADMIN' → crear + editar + eliminar. 'TENANT_GLOBAL' → depende de `alcance`. */
    scope?: 'SUPER_ADMIN' | 'TENANT_GLOBAL';
    /** Alcance que el SuperAdmin le dio al TenantGlobal (solo aplica con scope 'TENANT_GLOBAL'). Por defecto VER. */
    alcance?: AlcanceMultinivel;
    /** Tenant al que pertenecen los niveles. Sin ninguno = niveles globales; el backend prioriza el scope del JWT. */
    tenantSuperAdminId?: string | null;
    tenantGlobalId?: string | null;
    /** Tras guardar el alcance de los tenants (para que el padre recargue el del tenant activo). */
    onAlcanceGuardado?: () => void;
    /** Nombre del tenant cuyos niveles se ven (para el archivo exportado y el aviso al importar). */
    tenantLabel?: string | null;
}


export const FORMATO_ARCHIVO = 'mabs-niveles-referido';


export interface FilaImportada { GeneracionLevel: number; NombreLevel: string; porcentaje: number }


export type OrigenNiveles = 'TENANT_GLOBAL' | 'TENANT_SUPERADMIN' | 'GLOBAL';


export const ORIGEN_LABEL: Record<OrigenNiveles, string> = {
    TENANT_GLOBAL: 'Niveles propios del TenantGlobal',
    TENANT_SUPERADMIN: 'Niveles propios del TenantSuperAdmin',
    GLOBAL: 'Niveles globales',
};
