import type { TenantGlobalInfo } from '@/app/services/tenantUsuariosService';

export interface RolGlobalEditModalProps {
    open: boolean;
    onClose: () => void;
    usuario: {
        iud?: string;
        _id?: string;
        correo: string;
        rol?: string;
        rolGlobal?: { iud?: string; _id?: string; nombre?: string | null; codigo?: string | null } | null;
        nivel?: 'SA' | 'TG' | 'TC';
        tenantSuperAdminId?: string | null;
        tenantGlobalId?: string | null;
        perfil?: { tenantSuperAdminId?: string | null; tenantGlobalId?: string | null } | null;
        /** Usuario principal (padre) entre los que comparten rol y tenant. */
        usuarioPrincipalRol?: boolean;
    } | null;
    tenantsGlobales?: TenantGlobalInfo[];
    tenantGlobalActual?: { iud?: string; _id?: string; razon_social?: string | null; titulo?: string | null } | null;
    scope: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO';
    /**
     * Mostrar "Usuario principal (padre)": solo con excepción (otros usuarios con el mismo rol y tenant)
     * y cuando quien edita es padre del tenant.
     */
    permitirUsuarioPrincipal?: boolean;
    onSave: (id: string, data: Record<string, string>) => Promise<void>;
    onDeactivate?: (id: string) => Promise<void>;
    isUpdating?: boolean;
    isDeactivating?: boolean;
    updateError?: Error | null;
}

export interface RolOpcion {
    nombreRol: string;
    estado: boolean;
}

/** Rol del catálogo rolesglobales (GET /api/seguridad/roles-globales). */
export interface RolGlobalCatalogo {
    _id?: string;
    iud?: string;
    codigo?: string;
    nombre?: string;
    tipoAlcance?: string;
    asignable?: boolean;
    estado?: boolean;
    tenantGlobal?: string | { _id?: string; iud?: string } | null;
}

export interface FormState {
    rol: string;
    rolGlobalId: string;
    password: string;
    tenantDestinoTipo: 'SA' | 'TG';
    tenantDestinoId: string;
    parametrizarTenant: boolean;
    usuarioPrincipal: boolean;
}

