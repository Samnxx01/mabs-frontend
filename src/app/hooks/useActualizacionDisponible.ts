/**
 * @module
 * Detecta que hay una versión desplegada más nueva (sondeo de version.json, regreso a la pestaña y aviso en vivo).
 * Movido tal cual desde DeploymentUpdateNotice.
 */
import { useCallback, useEffect, useState } from 'react';
import { DEPLOYMENT_UPDATE_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { getVersionJson } from '@/app/services/comun/deploymentUpdateNoticeService';

declare const __APP_BUILD_ID__: string;

const CHECK_INTERVAL_MS = 60_000;

/** true cuando ya se sabe que hay una actualización publicada. */
export function useActualizacionDisponible(): boolean {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const checkVersion = useCallback(async (): Promise<void> => {
    if (import.meta.env.DEV || updateAvailable) return;
    try {
      const response = await getVersionJson();
      if (!response.ok) return;
      const manifest = await response.json() as { buildId?: string };
      const deployedBuildId = String(manifest?.buildId || '').trim();
      if (deployedBuildId && deployedBuildId !== __APP_BUILD_ID__) {
        setUpdateAvailable(true);
      }
    } catch {
      // Un fallo temporal de red no debe interrumpir el trabajo del usuario.
    }
  }, [updateAvailable]);

  useEffect(() => {
    if (import.meta.env.DEV) return undefined;
    void checkVersion();
    const intervalId = window.setInterval(() => void checkVersion(), CHECK_INTERVAL_MS);
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'visible') void checkVersion();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [checkVersion]);

  useEffect(() => {
    const notifyUpdate = (): void => setUpdateAvailable(true);
    window.addEventListener(DEPLOYMENT_UPDATE_BROWSER_EVENT, notifyUpdate);
    return () => window.removeEventListener(DEPLOYMENT_UPDATE_BROWSER_EVENT, notifyUpdate);
  }, []);

  return updateAvailable;
}
