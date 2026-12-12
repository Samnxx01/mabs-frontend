/** @module Guardado de la autorizacion de usuarios y de la parametrizacion de tarjetas, con sus validaciones. */
import type { Dispatch, SetStateAction } from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type InventarioConfigTarjeta } from '@/app/services/inventarioService';
import { normalizePathKey } from '../../../inventario/inventarioFormularioPathMatch';
import { InventarioFormulariosTenantSavePayload, FormRow, normalizarIdApi, resolverRutaIdDesdeTarjetaConfig, buildTarjetaConfigPayload, usuarioPerteneceAlgunaSaMarcada, InventarioFormulariosTenantModalProps } from '../inventarioFormulariosTenantModalTipos';
import { construirPayloadFormularios, tarjetaConfigDeModulo } from './payloadFormulariosTenant';
import type { RamasFormulariosTenant } from './useRamasFormulariosTenant';

interface GuardadoFormulariosOpciones {
  modules: NonNullable<InventarioFormulariosTenantModalProps['modules']>;
  onFormulariosAutorizacionApplied: InventarioFormulariosTenantModalProps['onFormulariosAutorizacionApplied'];
  ramas: RamasFormulariosTenant;
  rows: FormRow[];
  selectedRutas: Record<string, boolean>;
  rutaIdsMarcados: string[];
  saIdsMarcados: string[];
  usarSaMultiSelect: boolean;
  esDios: boolean;
  saving: boolean;
  setSaving: Dispatch<SetStateAction<boolean>>;
  moduloParametrizarPath: string | null;
  selectedTarjetaConfigId: string | null;
  tarjetaSeleccionadaAutorizacion: InventarioConfigTarjeta | null;
  tarjetaModuloActiva: InventarioConfigTarjeta | null;
  alcanceParametrizacionIds: string[];
  setOpenAutorizacion: (next: boolean) => void;
  setOpenParametrizacion: (next: boolean) => void;
}

/** Solo DIOS persiste; el backend vuelve a validarlo. */
export function useGuardadoFormulariosTenant({ modules, onFormulariosAutorizacionApplied, ramas, rows, selectedRutas, rutaIdsMarcados, saIdsMarcados, usarSaMultiSelect, esDios, saving, setSaving, moduloParametrizarPath, selectedTarjetaConfigId, tarjetaSeleccionadaAutorizacion, tarjetaModuloActiva, alcanceParametrizacionIds, setOpenAutorizacion, setOpenParametrizacion }: GuardadoFormulariosOpciones) {
  const { loading, meta, seleccionSaId, usuarios, selectedUsuarios, refreshTarjetasConfig } = ramas;

  const resolverSaIdsParaGuardar = (): string[] => {
    const normList = (ids: string[]) =>
      [...new Set(ids.map((id) => normalizarIdApi(id)).filter(Boolean))];

    if (usarSaMultiSelect) {
      const marcados = normList(saIdsMarcados);
      if (marcados.length) return marcados;
    }

    const anclaRaw =
      meta?.tenantSuperAdminAnclaId ||
      meta?.jwtTenantSuperAdminCanonicoId ||
      seleccionSaId ||
      saIdsMarcados[0] ||
      '';
    const ancla = normalizarIdApi(anclaRaw);
    if (ancla) return [ancla];

    return normList(saIdsMarcados);
  };

  const ejecutarGuardado = async (
    payload: InventarioFormulariosTenantSavePayload,
    opts: { cerrarAutorizacion?: boolean; cerrarParametrizacion?: boolean } = {},
  ): Promise<void> => {
    const saIdsGuardar = resolverSaIdsParaGuardar();
    if (esDios && !saIdsGuardar.length) {
      toast.warning(
        usarSaMultiSelect && saIdsMarcados.length > 0
          ? 'El TenantSuperAdmin marcado no tiene un id válido. Vuelve a marcarlo en la lista.'
          : usarSaMultiSelect
            ? 'Marca al menos un TenantSuperAdmin en la lista (o usa «Marcar todos»).'
            : 'Elige un tenantSuperAdmin valido (rama con tenants y usuarios) antes de guardar.',
      );
      return;
    }

    const saTargets = esDios ? saIdsGuardar : saIdsGuardar.slice(0, 1);
    const usuariosFueraDeRama = payload.usuarioIds.filter(
      (uid) => !usuarioPerteneceAlgunaSaMarcada(uid, saTargets, usuarios),
    );
    if (saTargets.length > 1 && usuariosFueraDeRama.length) {
      toast.error(
        'Hay usuarios marcados que no pertenecen a ninguno de los Tenant SuperAdmin seleccionados. Quita esos usuarios o marca la rama correcta.',
      );
      return;
    }

    const rutaIds = payload.rutas.map((r) => r.rutaId);
    if (opts.cerrarAutorizacion) setOpenAutorizacion(false);
    if (opts.cerrarParametrizacion) setOpenParametrizacion(false);
    toast.info(
      `Guardando autorizaciones en segundo plano para ${saTargets.length} rama(s). Puedes continuar usando el aplicativo.`,
    );
    setSaving(true);
    try {
      const moduloSeleccionado = modules.find(
        (m) => normalizePathKey(m.path) === normalizePathKey(moduloParametrizarPath || ''),
      );
      const tarjetaConfigBody =
        buildTarjetaConfigPayload(tarjetaSeleccionadaAutorizacion || tarjetaModuloActiva)
        ?? (moduloSeleccionado ? tarjetaConfigDeModulo(moduloSeleccionado) : undefined);

      let totalActualizadas = 0;
      const todosFallos: Array<{ rutaId: string; ok: boolean; error?: string }> = [];

      if (saTargets.length > 1) {
        const { actualizadas, resultados } = await inventarioService.aplicarFormulariosAutorizacion({
          rutaIds,
          tenantIds: payload.tenantIds,
          usuarioIds: payload.usuarioIds,
          tenantSuperAdminId: saTargets[0],
          tenantSuperAdminIds: saTargets,
          tarjetaConfig: tarjetaConfigBody,
        });
        totalActualizadas = actualizadas;
        todosFallos.push(...resultados.filter((r) => !r.ok));
      } else {
        for (const idSa of saTargets) {
          const { actualizadas, resultados } = await inventarioService.aplicarFormulariosAutorizacion({
            rutaIds,
            tenantIds: payload.tenantIds,
            usuarioIds: payload.usuarioIds,
            tenantSuperAdminId: idSa,
            tarjetaConfig: tarjetaConfigBody,
          });
          totalActualizadas += actualizadas;
          todosFallos.push(...resultados.filter((r) => !r.ok));
        }
      }

      const fallos = todosFallos;
      if (totalActualizadas > 0) {
        toast.success(
          saTargets.length > 1
            ? `Actualizadas ${totalActualizadas} ruta(s) en ${saTargets.length} tenant(s) SuperAdmin.`
            : tarjetaConfigBody && !opts.cerrarAutorizacion
              ? `Parametrizacion de menu guardada (${totalActualizadas} ruta(s)).`
              : `Actualizadas ${totalActualizadas} ruta(s) via inventario.`,
        );
      }
      if (fallos.length) {
        toast.error(`${fallos.length} ruta(s) fallaron: ${fallos.map((f) => f.error || f.rutaId).join('; ')}`);
      }
      if (totalActualizadas > 0) {
        onFormulariosAutorizacionApplied?.();
        await refreshTarjetasConfig(seleccionSaId || saIdsGuardar[0]);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al guardar';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const puedeGuardarParametrizacion = Boolean(
    esDios
    && !loading
    && !saving
    && (!modules.length || moduloParametrizarPath)
    && rutaIdsMarcados.length > 0
    && alcanceParametrizacionIds.length > 0,
  );

  const guardarParametrizacion = async (): Promise<void> => {
    if (!esDios) {
      toast.error('Se requiere rol DIOS para guardar parametrizacion de menu.');
      return;
    }
    if (modules.length > 0 && !moduloParametrizarPath) {
      toast.warning('Marca que modulo de inventario vas a parametrizar.');
      return;
    }
    const rutaIds = rutaIdsMarcados;
    if (!rutaIds.length) {
      toast.warning('Selecciona al menos un formulario o subformulario.');
      return;
    }

    const saIdsGuardar = alcanceParametrizacionIds;
    if (!saIdsGuardar.length) {
      toast.warning(
        'Sin alcance tenantSuperAdmin desde ConfigInventario. Abre el modal desde una tarjeta o con sesion que tenga ancla en el JWT.',
      );
      return;
    }

    const moduloSeleccionado = modules.find(
      (m) => normalizePathKey(m.path) === normalizePathKey(moduloParametrizarPath || ''),
    );
    const tarjetaConfig = moduloSeleccionado
      ? tarjetaConfigDeModulo(moduloSeleccionado)
      : tarjetaSeleccionadaAutorizacion
        ? buildTarjetaConfigPayload(tarjetaSeleccionadaAutorizacion)
        : undefined;

    if (!tarjetaConfig?.moduloPath && !tarjetaConfig?.tituloModulo) {
      toast.warning('No se pudo construir la metadata del modulo para la tarjeta.');
      return;
    }

    setSaving(true);
    try {
      let totalUpserted = 0;
      for (const saId of saIdsGuardar) {
        const { upserted } = await inventarioService.guardarParametrizacionTarjeta({
          rutaIds,
          tenantSuperAdminId: saId,
          tarjetaConfig,
        });
        totalUpserted += upserted;
      }
      if (totalUpserted > 0) {
        toast.success(
          `Parametrizacion guardada en inventarioconfigtarjetas (${totalUpserted} tarjeta(s)). Ahora abre Autorizacion de formulario para asignar usuarios.`,
        );
        onFormulariosAutorizacionApplied?.();
        await refreshTarjetasConfig(saIdsGuardar[0]);
      } else {
        toast.info('Sin cambios en inventarioconfigtarjetas.');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error
        ? e.message.replace(/^\[\d+\]\s*/, '')
        : 'Error al guardar parametrizacion';
      if (/ya se encuentra parametrizada/i.test(msg)) {
        toast.warning(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const guardar = async (): Promise<void> => {
    if (!esDios) {
      toast.error('Se requiere rol DIOS para guardar formulariosConfig.');
      return;
    }
    const payload = construirPayloadFormularios(selectedRutas, selectedUsuarios, rows);
    if (!payload.rutas.length && tarjetaSeleccionadaAutorizacion) {
      const rutaIdTarjeta = resolverRutaIdDesdeTarjetaConfig(tarjetaSeleccionadaAutorizacion, rows);
      if (rutaIdTarjeta) {
        const row = rows.find((r) => normalizarIdApi(r.id) === rutaIdTarjeta);
        payload.rutas = [{
          rutaId: rutaIdTarjeta,
          path: row?.path || tarjetaSeleccionadaAutorizacion.path || '',
          name: row?.name || tarjetaSeleccionadaAutorizacion.titulo || '',
          tipoNodo: row?.tipoNodo || '',
        }];
      }
    }
    if (
      modules.length > 0
      && !moduloParametrizarPath
      && !selectedTarjetaConfigId
      && !tarjetaSeleccionadaAutorizacion
    ) {
      toast.warning('Marca que modulo de inventario vas a parametrizar o elige una tarjeta guardada.');
      return;
    }
    if (!payload.rutas.length) {
      toast.warning('Selecciona al menos un formulario o subformulario.');
      return;
    }
    if (!payload.usuarioIds.length) {
      toast.warning('Selecciona al menos un usuario autorizado (rol con tenantSuperAdmin en jerarquia corporativa).');
      return;
    }

    await ejecutarGuardado(payload, { cerrarAutorizacion: true });
  };

  return { puedeGuardarParametrizacion, guardarParametrizacion, guardar };
}
