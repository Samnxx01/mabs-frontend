import { useState } from 'react';
import { toast } from 'react-toastify';
import { tenantDbService, type TenantDbConfig, type SyncColeccion, type SyncPreview } from '@/app/services/tenantDbService';
import { resolverConfigId, resolveSourceConfigIdFromCol, parseSyncFiltro } from './tenantDbCalculos';

/** Sincronización de una colección: diálogo de datos, vista previa y ejecución. */
export function useSincronizacionDatos({ cargarConfigs }: { cargarConfigs: () => Promise<void> }) {
  // ── Sync manual ──
  const [syncManualLoading, setSyncManualLoading] = useState<string | null>(null); // "tenantId:coleccion"

  const [dlgSyncDatos, setDlgSyncDatos] = useState(false);

  const [syncDataTarget, setSyncDataTarget] = useState<{ config: TenantDbConfig; col: SyncColeccion } | null>(null);

  const [syncDataForm, setSyncDataForm] = useState({
    modo: 'incremental' as 'full' | 'incremental',
    filtroTexto: '',
    selectedIds: [] as string[],
  });

  const [syncPreview, setSyncPreview] = useState<SyncPreview | null>(null);

  const [syncPreviewLoading, setSyncPreviewLoading] = useState(false);

  const [dlgSyncManual, setDlgSyncManual] = useState(false);

  const handleAbrirSyncDatos = (config: TenantDbConfig, col: SyncColeccion) => {
    setSyncDataTarget({ config, col });
    setSyncDataForm({
      modo: (col.modo || 'incremental') as 'full' | 'incremental',
      filtroTexto: col.filtro ? JSON.stringify(col.filtro, null, 2) : '',
      selectedIds: [],
    });
    setSyncPreview(null);
    setDlgSyncDatos(true);
  };

  const handlePreviewSyncDatos = async (modoOverride?: 'full' | 'incremental') => {
    if (!syncDataTarget) {
      toast.warning('Selecciona una sincronizacion');
      return;
    }

    const targetConfigId = resolverConfigId(syncDataTarget.config);
    const sourceConfigId = resolveSourceConfigIdFromCol(syncDataTarget.col);
    if (!sourceConfigId) {
      toast.warning('No se pudo resolver la conexion padre');
      return;
    }

    const modoActual = modoOverride ?? syncDataForm.modo;
    setSyncPreviewLoading(true);
    try {
      const filtro = parseSyncFiltro(syncDataForm.filtroTexto);
      const res = await tenantDbService.previewSync(targetConfigId, {
        sourceConfigId,
        coleccion: syncDataTarget.col.coleccion,
        modo: modoActual,
        filtro,
        selectedIds: modoActual === 'incremental' ? syncDataForm.selectedIds : null,
      });
      setSyncPreview(res.data);
      toast.success('Preview generado');
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'No se pudo generar el preview');
    } finally {
      setSyncPreviewLoading(false);
    }
  };

  const handleEjecutarSyncDatos = async () => {
    if (!syncDataTarget) {
      toast.warning('Selecciona una sincronizacion');
      return;
    }

    const targetConfigId = resolverConfigId(syncDataTarget.config);
    const sourceConfigId = resolveSourceConfigIdFromCol(syncDataTarget.col);
    if (!sourceConfigId) {
      toast.warning('No se pudo resolver la conexion padre');
      return;
    }

    let filtro: Record<string, unknown> | null;
    try {
      filtro = parseSyncFiltro(syncDataForm.filtroTexto);
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Filtro invalido');
      return;
    }

    const coleccion = syncDataTarget.col.coleccion;
    const key = `${targetConfigId}:${coleccion}`;

    // La sincronización de una sola colección ya puede tardar varios segundos (watcher,
    // escritura transaccional) — cerramos el modal y avisamos por toast al terminar, en
    // vez de dejar el formulario bloqueado esperando la respuesta.
    setDlgSyncDatos(false);
    setSyncPreview(null);
    setSyncManualLoading(key);

    const toastId = toast.loading(`Sincronizando "${coleccion}"...`);
    try {
      const res = await tenantDbService.ejecutarSync(targetConfigId, {
        sourceConfigId,
        coleccion,
        modo: syncDataForm.modo,
        filtro,
        selectedIds: syncDataForm.modo === 'incremental' ? syncDataForm.selectedIds : null,
      });
      toast.update(toastId, {
        render: `Sync completado (${coleccion}): ${res.data?.copiados ?? 0} documentos copiados`,
        type: 'success',
        isLoading: false,
        autoClose: 5000,
      });
      void cargarConfigs();
    } catch (err: unknown) {
      toast.update(toastId, {
        render: (err as Error)?.message ?? `Error ejecutando sincronización de "${coleccion}"`,
        type: 'error',
        isLoading: false,
        autoClose: 8000,
      });
    } finally {
      setSyncManualLoading(null);
    }
  };

  return {
    syncManualLoading,
    dlgSyncDatos,
    setDlgSyncDatos,
    syncDataTarget,
    syncDataForm,
    setSyncDataForm,
    syncPreview,
    setSyncPreview,
    syncPreviewLoading,
    dlgSyncManual,
    setDlgSyncManual,
    handleAbrirSyncDatos,
    handlePreviewSyncDatos,
    handleEjecutarSyncDatos,
  };
}
