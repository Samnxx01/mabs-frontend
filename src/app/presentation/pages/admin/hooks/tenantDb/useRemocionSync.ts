import { useState } from 'react';
import { toast } from 'react-toastify';
import { tenantDbService, type TenantDbConfig } from '@/app/services/tenantDbService';
import { resolverConfigId } from './tenantDbCalculos';

/** Confirmación para quitar una colección del sync, con o sin borrado en la base hija. */
export function useRemocionSync({ cargarConfigs }: { cargarConfigs: () => Promise<void> }) {
  const [dlgRemoverSync, setDlgRemoverSync] = useState(false);

  const [removerSyncTarget, setRemoverSyncTarget] = useState<{ config: TenantDbConfig; coleccion: string } | null>(null);

  const [removerSyncDropCollection, setRemoverSyncDropCollection] = useState(true);

  const [removerSyncLoading, setRemoverSyncLoading] = useState(false);

  const handleRemoverSync = (config: TenantDbConfig, coleccion: string) => {
    setRemoverSyncTarget({ config, coleccion });
    setRemoverSyncDropCollection(true);
    setDlgRemoverSync(true);
  };

  const confirmarRemoverSync = async () => {
    if (!removerSyncTarget) return;
    const id = resolverConfigId(removerSyncTarget.config);
    setRemoverSyncLoading(true);
    try {
      await tenantDbService.removerSync(id, removerSyncTarget.coleccion, {
        dropCollection: removerSyncDropCollection,
      });
      toast.success(
        removerSyncDropCollection
          ? 'Sync removida en master; datos borrados en la BD hija (coleccion eliminada o vaciada)'
          : 'Solo se quito la sync en master; los datos siguen en la BD hija'
      );
      setDlgRemoverSync(false);
      setRemoverSyncTarget(null);
      void cargarConfigs();
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Error removiendo sync');
    } finally {
      setRemoverSyncLoading(false);
    }
  };

  return {
    dlgRemoverSync,
    setDlgRemoverSync,
    removerSyncTarget,
    setRemoverSyncTarget,
    removerSyncDropCollection,
    setRemoverSyncDropCollection,
    removerSyncLoading,
    setRemoverSyncLoading,
    handleRemoverSync,
    confirmarRemoverSync,
  };
}
