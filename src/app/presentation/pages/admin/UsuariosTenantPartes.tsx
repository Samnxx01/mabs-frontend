import React from 'react';
import { Shield, Building2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { type TenantSuperTenantSinCorporativoItem } from '@/app/services/tenantUsuariosService';

/** Tipos, utilidades y piezas auxiliares de UsuariosTenant, separados del componente. */
export function SaLibreTreeNode({
    nodo,
    nivel,
}: {
    nodo: TenantSuperTenantSinCorporativoItem;
    nivel: number;
}): React.ReactElement {
    const t = nodo;
    const hijos = t.subTenantSuperAdmins ?? [];
    const lineaRama = (() => {
        if (t.ramaAsociada.padreFueraDeListaJerarquiaLibre) {
            return `Sub-rama (padre no aparece aquí: suele tener TG+corporativo en counters) · ref padre ${t.ramaAsociada.codigoJerarquiaPadre ?? t.ramaAsociada.tenantSuperAdminPadreId ?? '—'}`;
        }
        if (t.ramaAsociada.esRaiz) {
            return 'Raíz de rama (sin tenantSuperAdmin padre en BD)';
        }
        return `Sub-rama bajo SA ${t.ramaAsociada.codigoJerarquiaPadre ?? t.ramaAsociada.tenantSuperAdminPadreId ?? '—'}`;
    })();

    return (
        <div className={nivel > 0 ? 'border-l-2 border-primary/25 pl-3 pt-2' : ''}>
            <div className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0 text-primary" />
                    <span className="font-medium text-foreground">
                        {t.corporativoPerfil?.razon_social
                            ?? t.corporativoPerfil?.titulo
                            ?? t.codigoJerarquia
                            ?? 'Tenant SuperAdmin'}
                    </span>
                    {t.codigoJerarquia ? (
                        <Badge variant="outline" className="font-mono text-xs">
                            {t.codigoJerarquia}
                        </Badge>
                    ) : null}
                    <span className="text-[11px] font-mono text-muted-foreground">{String(t.iud)}</span>
                    <Badge
                        variant={t.estado === true || t.estado === 'activo' ? 'default' : 'secondary'}
                        className="text-xs"
                    >
                        {t.estado === true || t.estado === 'activo' ? 'Activo' : 'Inactivo'}
                    </Badge>
                    {hijos.length > 0 ? (
                        <Badge variant="secondary" className="text-xs">
                            {hijos.length} sub-rama{hijos.length !== 1 ? 's' : ''}
                        </Badge>
                    ) : null}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                    <Shield className="mr-1 inline h-3.5 w-3.5 align-text-bottom text-primary" />
                    {lineaRama}
                </p>
                {t.usuarioPrincipal?.correo ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                        Usuario enlazado al doc (usuarioId):{' '}
                        <span className="text-foreground">{t.usuarioPrincipal.correo}</span>
                    </p>
                ) : null}
            </div>
            {hijos.length > 0 ? (
                <div className="mt-2 space-y-2">
                    {hijos.map((sub) => (
                        <SaLibreTreeNode key={String(sub.iud)} nodo={sub} nivel={nivel + 1} />
                    ))}
                </div>
            ) : null}
        </div>
    );
}
