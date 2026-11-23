import { type TenantSuperTenantSinCorporativoItem } from '@/app/services/tenantUsuariosService';

/** Tipos, constantes y utilidades de UsuariosTenant, separados del componente y de su hook. */
export const RESPONSIVE_ACTION_BUTTON = 'w-full justify-center whitespace-normal text-center sm:w-auto';


export function countTenantSuperSaTree(nodes: TenantSuperTenantSinCorporativoItem[]): number {
    let c = 0;
    const walk = (arr: TenantSuperTenantSinCorporativoItem[]) => {
        for (const n of arr) {
            c++;
            if (n.subTenantSuperAdmins?.length) {
                walk(n.subTenantSuperAdmins);
            }
        }
    };
    walk(nodes);
    return c;
}

/** Un nodo tenantSuperTenant libre y sus sub-ramas (`parent` en BD). */
