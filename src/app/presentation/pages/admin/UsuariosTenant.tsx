import React from 'react';
import { RefreshCw, Shield, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AuditoriaCrudModal from '@/app/presentation/components/auditoria/AuditoriaCrudModal';
import { UsuarioGlobalModal } from '@/app/presentation/components/admin/usuarios-tenant/UsuarioGlobalModal';
import { UsuarioCorporativoModal } from '@/app/presentation/components/admin/usuarios-tenant/UsuarioCorporativoModal';
import { UsuarioSuperAdminModal } from '@/app/presentation/components/admin/usuarios-tenant/UsuarioSuperAdminModal';
import { RolGlobalEditModal } from '@/app/presentation/components/admin/usuarios-tenant/RolGlobalEditModal';
import { RolCorporativoEditModal } from '@/app/presentation/components/admin/usuarios-tenant/RolCorporativoEditModal';
import { RolesTgModal } from '@/app/presentation/components/admin/usuarios-tenant/RolesTgModal';
import { RolesGlobalesModal } from '@/app/presentation/components/admin/usuarios-tenant/RolesGlobalesModal';
import { RolesCorporativosModal } from '@/app/presentation/components/admin/usuarios-tenant/RolesCorporativosModal';
import { ParametrizacionMarcoAfiliadoModal } from '@/app/presentation/components/admin/usuarios-tenant/ParametrizacionMarcoAfiliadoModal';
import { UsuariosRolCorporativoListadoModal } from '@/app/presentation/components/admin/usuarios-tenant/UsuariosRolCorporativoListadoModal';
import { UsuariosTenantJerarquiaListadoModal } from '@/app/presentation/components/admin/usuarios-tenant/UsuariosTenantJerarquiaListadoModal';
import { TenantGobernanzaCentroModal } from '@/app/presentation/components/admin/usuarios-tenant/TenantGobernanzaCentroModal';
import { RegisUsuDirectoModal } from '@/app/presentation/components/admin/usuarios-tenant/RegisUsuDirectoModal';
import { type UsuarioRolCorporativoItem } from '@/app/presentation/components/admin/usuarios-tenant/usuariosRolCorporativoTypes';
import { useUsuariosTenant } from './hooks/useUsuariosTenant';
import { UsuariosEncabezado } from './components/usuarios-tenant/UsuariosEncabezado';
import { UsuariosOrganigramaSeccion } from './components/usuarios-tenant/UsuariosOrganigramaSeccion';
import { UsuariosDominiosDialog } from './components/usuarios-tenant/UsuariosDominiosDialog';
import { UsuariosDominioEdicionDialog } from './components/usuarios-tenant/UsuariosDominioEdicionDialog';
import { UsuariosEditarTenantGlobalDialog } from './components/usuarios-tenant/UsuariosEditarTenantGlobalDialog';

export default function UsuariosTenant(): React.ReactElement {
  const ctx = useUsuariosTenant();
  const {
    abrirDesdeGobernanza,
    cerrarSubmodalGobernanza,
    scope,
    perfilesSuperAdmin,
    tenantsGlobalesInfo,
    sincronizarCorporativo,
    openEditUser,
    sesionEsPrincipal,
    sesionSoloConsulta,
    permitirUsuarioPrincipal,
    handleGuardarGlobal,
    handleDesactivarGlobal,
    handleGuardarCorp,
    modalGlobal,
    setModalGlobal,
    modalSuperAdmin,
    setModalSuperAdmin,
    modalRegisUsu,
    setModalRegisUsu,
    nodoCorp,
    setNodoCorp,
    modalRolesGlobales,
    setModalRolesGlobales,
    modalRolesTg,
    setModalRolesTg,
    modalRolesCorporativos,
    setModalRolesCorporativos,
    modalParametrizacionMarco,
    setModalParametrizacionMarco,
    modalListadoUsuariosRolCorp,
    setModalListadoUsuariosRolCorp,
    modalListadoSaTgTc,
    setModalListadoSaTgTc,
    modalGobernanza,
    setModalGobernanza,
    modalAuditoriaUsuarios,
    setModalAuditoriaUsuarios,
    setRetornoGobernanza,
    editUserModal,
    setEditUserModal,
    editUserTarget,
    editUserSaving,
    editUserDeactivating,
    editUserTG,
    editCorpModal,
    setEditCorpModal,
    editCorpTarget,
    editCorpNodo,
    editCorpSaving,
    editCorpError,
    token,
    jerarquia,
    loadingJerarquia,
    errorJerarquia,
    refetch,
    isCreatingGlobal,
    errorCrearGlobal,
    crearUsuarioGlobal,
    isCreatingCorp,
    errorCrearCorp,
    crearUsuarioCorporativo,
    isCreatingSuperAdmin,
    errorCrearSuperAdmin,
    crearUsuarioSuperAdmin,
    isSincronizandoCanReferir,
    errorSincronizarCanReferir,
    isSincronizandoGlobalCanReferir,
    errorSincronizarGlobalCanReferir,
    sincronizarGlobalCanReferirUsuarios,
  } = ctx;

  // ─── Loading ──────────────────────────────────────────────────────────────
  if (loadingJerarquia) {
    return (
      <div className="flex items-center justify-center h-64 rounded-lg border border-border bg-card text-muted-foreground text-sm shadow-sm">
        Cargando jerarquía de usuarios...
      </div>
    );
  }


  if (errorJerarquia) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 rounded-lg border border-border bg-card shadow-sm">
        <p className="text-destructive text-sm">{errorJerarquia.message}</p>
        <Button variant="outline" size="sm" onClick={refetch}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Reintentar
        </Button>
      </div>
    );
  }


  if (!scope) {
    const publicChecks = jerarquia?.publicChecks;
    const todosConfigurados = publicChecks?.diosRolExists && publicChecks?.diosUserExists;

    return (
      <div className="min-h-full p-4 md:p-6 lg:p-8 bg-background text-foreground">
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-8">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold">Configuración inicial</h1>
            <p className="text-sm text-muted-foreground max-w-sm">
              {todosConfigurados
                ? 'El sistema ya tiene un administrador configurado. Inicia sesión para continuar.'
                : 'Para comenzar, crea el rol DIOS y luego el primer administrador del sistema.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-4 justify-center">
            {/* Rol Global */}
            <div className="flex flex-col items-center gap-1.5">
              {publicChecks?.diosRolExists ? (
                <Button size="sm" variant="outline" disabled className="opacity-60">
                  <Globe className="h-4 w-4 mr-2" />
                  Rol Global
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setModalRolesGlobales(true)}>
                  <Globe className="h-4 w-4 mr-2" />
                  Rol Global
                </Button>
              )}
              {publicChecks?.diosRolExists && (
                <span className="text-xs text-muted-foreground">Rol DIOS ya existe</span>
              )}
            </div>

            {/* Usuario SuperAdmin */}
            <div className="flex flex-col items-center gap-1.5">
              <Button
                size="sm"
                onClick={() => setModalSuperAdmin(true)}
                disabled={!publicChecks?.diosRolExists}
              >
                <Shield className="h-4 w-4 mr-2" />
                Usuario SuperAdmin
              </Button>
              {publicChecks?.diosUserExists && (
                <span className="text-xs text-muted-foreground">Registro público por tenant activo</span>
              )}
            </div>
          </div>
        </div>

        {/* Modales bootstrap */}
        <RolesGlobalesModal
          open={modalRolesGlobales}
          onClose={() => { setModalRolesGlobales(false); refetch(); }}
          scope="SUPER_ADMIN"
        />
        <UsuarioSuperAdminModal
          open={modalSuperAdmin}
          onClose={() => setModalSuperAdmin(false)}
          onSubmit={crearUsuarioSuperAdmin}
          isSubmitting={isCreatingSuperAdmin}
          submitError={errorCrearSuperAdmin}
          scope={'SUPER_ADMIN'}
          diosUserExists={Boolean(publicChecks?.diosUserExists)}
          onSincronizarGlobalCanReferir={token ? sincronizarGlobalCanReferirUsuarios : undefined}
          isSincronizandoGlobal={isSincronizandoGlobalCanReferir}
          sincronizarGlobalError={errorSincronizarGlobalCanReferir}
        />
      </div>
    );
  }


  return (
    <div className="min-h-full p-4 md:p-6 lg:p-8 space-y-6 bg-background text-foreground">
      {/* Encabezado */}
      <UsuariosEncabezado ctx={ctx} />

      {sesionEsPrincipal && (
        <p role="status" className="mx-auto max-w-5xl rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground">
          <span className="font-semibold">Eres el usuario principal (padre)</span> de tu rol y tenant: administras
          y creas tu jerarquía; los demás usuarios con tu mismo rol quedan en consulta.
        </p>
      )}
      {sesionSoloConsulta && (
        <p role="status" className="mx-auto max-w-5xl rounded-md border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
          Tu rol y tenant tienen un usuario principal (padre). Tu usuario tiene acceso de consulta.
        </p>
      )}

      <UsuariosOrganigramaSeccion ctx={ctx} />

      {/* Modales */}
      <UsuarioSuperAdminModal
        open={modalSuperAdmin}
        onClose={() => setModalSuperAdmin(false)}
        onSubmit={crearUsuarioSuperAdmin}
        isSubmitting={isCreatingSuperAdmin}
        submitError={errorCrearSuperAdmin}
        scope={scope as 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO'}
        onSincronizarGlobalCanReferir={token ? sincronizarGlobalCanReferirUsuarios : undefined}
        isSincronizandoGlobal={isSincronizandoGlobalCanReferir}
        sincronizarGlobalError={errorSincronizarGlobalCanReferir}
      />
      <RegisUsuDirectoModal
        open={modalRegisUsu}
        onClose={() => setModalRegisUsu(false)}
        perfiles={perfilesSuperAdmin}
        onCreated={refetch}
      />

      <UsuarioGlobalModal
        open={modalGlobal}
        onClose={() => setModalGlobal(false)}
        onSubmit={crearUsuarioGlobal}
        isSubmitting={isCreatingGlobal}
        submitError={errorCrearGlobal}
        tenantsGlobales={tenantsGlobalesInfo}
        scope={scope as 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO'}
      />

      {/* Modal Dominios */}
      <UsuariosDominiosDialog ctx={ctx} />

      <UsuariosDominioEdicionDialog ctx={ctx} />

      <UsuarioCorporativoModal
        open={nodoCorp !== null}
        onClose={() => setNodoCorp(null)}
        onSubmit={crearUsuarioCorporativo}
        isSubmitting={isCreatingCorp}
        submitError={errorCrearCorp}
        tenantCorporativo={nodoCorp?.tenantCorporativo ?? null}
        scope={scope as 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO'}
        onSincronizarCanReferir={nodoCorp ? sincronizarCorporativo : undefined}
        isSincronizando={isSincronizandoCanReferir}
        sincronizarError={errorSincronizarCanReferir}
      />

      {/* ── Modales de gestión de catálogo de roles ──────────────────── */}
      <RolesGlobalesModal
        open={modalRolesGlobales}
        onClose={() => cerrarSubmodalGobernanza(() => setModalRolesGlobales(false))}
        scope={scope as 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO'}
      />
      <RolesTgModal
        open={modalRolesTg}
        onClose={() => cerrarSubmodalGobernanza(() => setModalRolesTg(false))}
      />
      <RolesCorporativosModal
        open={modalRolesCorporativos}
        onClose={() => cerrarSubmodalGobernanza(() => setModalRolesCorporativos(false))}
      />

      <TenantGobernanzaCentroModal
        open={modalGobernanza}
        onClose={() => {
          setRetornoGobernanza(false);
          setModalGobernanza(false);
        }}
        scope={scope}
        resumen={{
          superAdmins: jerarquia?.superAdmins.length ?? 0,
          tenantGlobales: jerarquia?.tenantsGlobales.length ?? 0,
          usuariosCorporativos: jerarquia?.usuariosRolCorporativo?.length ?? 0,
        }}
        onAbrirUsuariosJerarquia={() => {
          abrirDesdeGobernanza(setModalListadoSaTgTc);
        }}
        onAbrirUsuariosCorporativos={() => {
          abrirDesdeGobernanza(setModalListadoUsuariosRolCorp);
        }}
        onAbrirRolesGlobales={() => {
          abrirDesdeGobernanza(setModalRolesGlobales);
        }}
        onAbrirRolesTg={() => {
          abrirDesdeGobernanza(setModalRolesTg);
        }}
        onAbrirRolesCorporativos={() => {
          abrirDesdeGobernanza(setModalRolesCorporativos);
        }}
        onAbrirModulosRutas={() => {
          abrirDesdeGobernanza(setModalParametrizacionMarco);
        }}
      />

      <ParametrizacionMarcoAfiliadoModal
        open={modalParametrizacionMarco}
        onClose={() => cerrarSubmodalGobernanza(() => setModalParametrizacionMarco(false))}
      />

      <AuditoriaCrudModal
        open={modalAuditoriaUsuarios}
        onOpenChange={setModalAuditoriaUsuarios}
        entidad="USUARIO_TENANT"
        titulo="Auditoría · Usuarios Tenant (altas y cambios)"
        recursoEnVivo="usuarios-tenant"
      />

      <UsuariosTenantJerarquiaListadoModal
        open={modalListadoSaTgTc}
        onClose={() => cerrarSubmodalGobernanza(() => setModalListadoSaTgTc(false))}
        onEditUsuario={(u) => {
          setModalListadoSaTgTc(false);
          void openEditUser(u);
        }}
      />

      <UsuariosRolCorporativoListadoModal
        open={modalListadoUsuariosRolCorp}
        onClose={() => cerrarSubmodalGobernanza(() => setModalListadoUsuariosRolCorp(false))}
        onEditUsuario={(u: UsuarioRolCorporativoItem) => {
          setModalListadoUsuariosRolCorp(false);
          void openEditUser(u);
        }}
      />

      {/* ── Modal Editar Rol Global ───────────────────────────────────── */}
      <RolGlobalEditModal
        open={editUserModal}
        onClose={() => cerrarSubmodalGobernanza(() => setEditUserModal(false))}
        usuario={editUserTarget}
        tenantGlobalActual={editUserTG}
        tenantsGlobales={scope === 'SUPER_ADMIN' ? tenantsGlobalesInfo : []}
        scope={scope as 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO'}
        permitirUsuarioPrincipal={permitirUsuarioPrincipal}
        onSave={handleGuardarGlobal}
        onDeactivate={handleDesactivarGlobal}
        isUpdating={editUserSaving}
        isDeactivating={editUserDeactivating}
      />

      {/* ── Modal Editar Rol Corporativo ──────────────────────────────── */}
      <RolCorporativoEditModal
        open={editCorpModal}
        onClose={() => setEditCorpModal(false)}
        usuario={editCorpTarget}
        tenantCorporativo={editCorpNodo?.tenantCorporativo ?? null}
        onSave={handleGuardarCorp}
        isUpdating={editCorpSaving}
        updateError={editCorpError}
      />

      {/* ── Modal Editar TenantGlobal ────────────────────────────────── */}
      <UsuariosEditarTenantGlobalDialog ctx={ctx} />
    </div>
  );

}
