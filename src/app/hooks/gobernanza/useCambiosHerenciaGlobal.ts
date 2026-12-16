/**
 * @module
 * Refresco de la herencia global por regla ante avisos en vivo, movido tal cual desde HerenciaGlobalRegla.
 * Se agrupan los avisos durante 300 ms antes de volver a consultar.
 */
import { useEffect } from 'react';
import { GOBERNANZA_BROWSER_EVENT, HERENCIA_GLOBAL_BROWSER_EVENT } from '@/app/realtime/dataRealtime';

/** Llama a `cargarCatalogo(tenantId)` cuando cambian la herencia global o las reglas/herencias del tenant. */
export function useCambiosHerenciaGlobal(tenantId: string, cargarCatalogo: (id: string) => Promise<unknown>): void {
  // Cambios hechos por otros usuarios del tenant: se refresca el catálogo sin pisar la selección en curso
  // y sin tocar las rutas autorizadas (no usa el aviso global de gobernanza).
  useEffect(() => {
    if (!tenantId) return undefined;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    let activo = true, cargando = false, pendiente = false;
    const alCambiar = (): void => {
      if (!activo) return;
      pendiente = true;
      if (cargando || temporizador !== undefined) return;
      temporizador = setTimeout(async () => {
        temporizador = undefined;
        cargando = true;
        pendiente = false;
        try { await cargarCatalogo(tenantId); } catch { /* El consumidor conserva su tratamiento del error. */ }
        finally { cargando = false; if (activo && pendiente) alCambiar(); }
      }, 300);
    };
    // Cambiar una regla del tenant global (techo de vistas/acciones) también cambia el catálogo de esta pantalla.
    const alCambiarGobernanza = (evento: Event): void => {
      const scopes = (evento as CustomEvent<{ scopes?: string[] }>).detail?.scopes ?? [];
      if (scopes.includes('reglas') || scopes.includes('herencias')) alCambiar();
    };
    window.addEventListener(HERENCIA_GLOBAL_BROWSER_EVENT, alCambiar);
    window.addEventListener(GOBERNANZA_BROWSER_EVENT, alCambiarGobernanza);
    return () => {
      activo = false;
      clearTimeout(temporizador);
      window.removeEventListener(HERENCIA_GLOBAL_BROWSER_EVENT, alCambiar);
      window.removeEventListener(GOBERNANZA_BROWSER_EVENT, alCambiarGobernanza);
    };
  }, [tenantId, cargarCatalogo]);
}
