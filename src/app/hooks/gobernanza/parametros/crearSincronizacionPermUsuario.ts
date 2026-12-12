import { conGuardiaRedireccion } from "@/app/router/redireccionRutasGuard";
import { getPermisosCreacionAdminTenantGlobal } from "@/app/services/admin/parametrosGobernanzaService";
import { leerProp } from "@/app/services/gobernanza/support/objetoAbiertoGobernanza";
import { type PermisoItem } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { toast } from "react-toastify";
import type { crearSelectoresReglasGobernanza } from '@/app/services/gobernanza/selectoresReglasGobernanzaService';
import type { useEstadoHerenciasGobernanza } from './useEstadoHerenciasGobernanza';
import type { crearCargaGobernanza } from '@/app/hooks/gobernanza/crearCargaGobernanza';
import type { crearFormulariosGobernanza } from '@/app/hooks/gobernanza/crearFormulariosGobernanza';
import type { useEstadoRecursosGobernanza } from './useEstadoRecursosGobernanza';

type Opciones = Pick<ReturnType<typeof crearSelectoresReglasGobernanza>, 'getFieldValue'>
  & Pick<ReturnType<typeof useEstadoHerenciasGobernanza>, 'setReglasHerenciaSyncBusy' | 'usuariosDestinoSel'>
  & Pick<ReturnType<typeof crearCargaGobernanza>, 'hydrateData'>
  & Pick<ReturnType<typeof crearFormulariosGobernanza>, 'cargarHerenciasExistentesTG' | 'cargarUsuariosParaEndpoint' | 'aplicarHeredaYCatalogoPermUsuario'>
  & Pick<ReturnType<typeof useEstadoRecursosGobernanza>, 'setSuiteSelByEndpoint'>
  & {
  setFieldValue: (endpointId: string, key: string, value: string) => void;
  setPermisos: (endpointId: string, value: PermisoItem[]) => void;
};

/** Sincroniza reglas y herencias para los permisos de usuarios de un TenantGlobal. */
export function crearSincronizacionPermUsuario(opciones: Opciones) {
    const {
        getFieldValue, setReglasHerenciaSyncBusy, hydrateData, cargarHerenciasExistentesTG,
        cargarUsuariosParaEndpoint, setFieldValue, setSuiteSelByEndpoint, usuariosDestinoSel,
        aplicarHeredaYCatalogoPermUsuario, setPermisos,
    } = opciones;
    const sincronizarReglasPermUsuarioTenantGlobal = conGuardiaRedireccion(async () => {
        const endpointId = 'perm-usuario-tenant-global';
        const tgSel = String(getFieldValue(endpointId, 'tenantGlobalScope') || '').trim();
        if (!tgSel) {
            toast.warning('Selecciona TenantGlobal antes de sincronizar reglas.');
            return;
        }
        setReglasHerenciaSyncBusy(true);
        try {
            const qsSync = new URLSearchParams();
            qsSync.set('tenantGlobal', tgSel);
            qsSync.set('incluirSuperAdmin', 'false');
            qsSync.set('soloActivos', 'true');
            qsSync.set('sincronizar', 'true');
            try {
                const syncPayload: unknown = await getPermisosCreacionAdminTenantGlobal(qsSync);
                const ctxSync = Number(leerProp(syncPayload, 'sincronizacionResumen', 'contextosSincronizados') ?? 0);
                if (ctxSync > 0) {
                    toast.info(`Servidor alineó ${ctxSync} contexto(s) de herencia con reglas.`);
                }
            }
            catch (syncErr: unknown) {
                toast.warning(String((syncErr as Error | undefined)?.message || syncErr || 'GET sincronizar herencias no disponible; se sigue con recarga local.'));
            }
            await hydrateData({ force: true });
            const herenciasTg = await cargarHerenciasExistentesTG(tgSel);
            await cargarUsuariosParaEndpoint(endpointId, tgSel);
            setFieldValue(endpointId, 'heredaGlobal', '');
            setSuiteSelByEndpoint((prev) => ({ ...prev, [endpointId]: '' }));
            const usuariosSel = new Set((usuariosDestinoSel[endpointId] || []).map((id) => String(id).trim()).filter(Boolean));
            aplicarHeredaYCatalogoPermUsuario(endpointId, tgSel, herenciasTg, Array.from(usuariosSel));
            setPermisos(endpointId, [{ vistaId: '', accionId: [] }]);
            toast.success(herenciasTg.length
                ? 'Catálogo actualizado: herencias y reglas releídas; checks según parametrización existente de usuarios seleccionados.'
                : 'Catálogo actualizado. Marca usuarios destino y herencia para continuar.');
        }
        catch (error: unknown) {
            toast.error(String((error as Error | undefined)?.message || 'No se pudo sincronizar reglas'));
        }
        finally {
            setReglasHerenciaSyncBusy(false);
        }
    });
    return {
        sincronizarReglasPermUsuarioTenantGlobal,
    };
}
