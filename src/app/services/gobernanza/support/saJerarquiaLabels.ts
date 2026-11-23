/** Datos y funciones compartidas fuera de la capa visual. */
export function formatSaJerarquiaOptionLabel(meta: SaJerarquiaLabelMeta): string {
    const codigo = String(meta.codigoJerarquia || 'SA').trim();
    const corp = String(meta.coporativoNombre || '').trim();
    const rol = String(meta.rolNombre || '').trim();
    const usr = [meta.usuarioNombre, meta.usuarioCorreo].filter(Boolean).join(' · ');
    if (usr)
        return rol ? `${codigo} · ${usr} · ${rol}` : `${codigo} · ${usr}`;
    if (corp)
        return rol ? `${codigo} · ${corp} · ${rol}` : `${codigo} · ${corp}`;
    return rol ? `${codigo} · ${rol}` : codigo;
}
export function formatSaTenantJerarquiaSelectLabel(meta: SaJerarquiaLabelMeta): string {
    const codigo = String(meta.codigoJerarquia || 'SA').trim();
    const corp = String(meta.coporativoNombre || '').trim();
    const rol = String(meta.rolNombre || '').trim();
    if (corp)
        return rol ? `${codigo} · ${corp} · ${rol}` : `${codigo} · ${corp}`;
    return rol ? `${codigo} · ${rol}` : codigo;
}
export function formatSaUsuarioParametrizarLabel(meta: SaJerarquiaLabelMeta): string {
    const rol = String(meta.rolNombre || '').trim();
    const nombre = String(meta.usuarioNombre || '').trim();
    const correo = String(meta.usuarioCorreo || '').trim();
    const usr = nombre
        ? `${nombre}${correo ? ` (${correo})` : ''}`
        : correo || '';
    if (usr)
        return rol ? `${rol} - ${usr}` : usr;
    const corp = String(meta.coporativoNombre || '').trim();
    if (corp)
        return rol ? `${rol} - ${corp}` : corp;
    return rol || String(meta.codigoJerarquia || meta.id || 'Tenant SuperAdmin').trim();
}
export type SaJerarquiaLabelMeta = {
    id?: string;
    codigoJerarquia?: string | null;
    coporativoNombre?: string | null;
    rolNombre?: string | null;
    usuarioNombre?: string | null;
    usuarioCorreo?: string | null;
};
