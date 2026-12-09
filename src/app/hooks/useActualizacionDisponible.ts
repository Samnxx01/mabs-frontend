/**
 * @module
 * El aviso solo se activa cuando la compuerta confirma que ambos despliegues
 * terminaron y permanecieron estables.
 */
import { useEffect, useState } from 'react';
import { DEPLOYMENT_UPDATE_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { getBackendVivo, getVersionJson, verificarFrontendServido } from '@/app/services/comun/deploymentUpdateNoticeService';
import {
  estadoInicialCompuerta,
  evaluarDespliegue,
  registrarAviso,
  type MuestraDespliegue,
  type RegistroAviso,
} from '@/app/services/comun/compuertaDespliegue';

declare const __APP_BUILD_ID__: string;

const INTERVALO_NORMAL_MS = 60_000;
const INTERVALO_VERIFICANDO_MS = 20_000;
const CLAVE_AVISOS = 'mabs:aviso-despliegue';

/** Cuenta una aparición del aviso de esta versión; false si ya se mostró el máximo. */
const puedeAvisar = (clave: string): boolean => {
  try {
    const previo = JSON.parse(localStorage.getItem(CLAVE_AVISOS) || 'null') as RegistroAviso | null;
    const { mostrar, registro } = registrarAviso(previo, clave);
    localStorage.setItem(CLAVE_AVISOS, JSON.stringify(registro));
    return mostrar;
  } catch {
    return true; // Sin almacenamiento no se puede contar entre recargas.
  }
};

/** Lee las dos versiones publicadas; un fallo de red cuenta como «todavía no disponible». */
const leerMuestra = async (): Promise<MuestraDespliegue> => {
  const [front, back] = await Promise.all([
    getVersionJson()
      .then(async (r) => (r.ok ? String(((await r.json()) as { buildId?: string })?.buildId || '').trim() || null : null))
      .catch(() => null),
    getBackendVivo()
      .then(async (r) => {
        // Un backend anterior a esta ruta responde 404: está arriba, pero no informa versión.
        if (r.status === 404) return { disponible: true, version: null };
        if (!r.ok) return { disponible: false, version: null };
        const cuerpo = (await r.json()) as { version?: string | null };
        return { disponible: true, version: String(cuerpo?.version || '').trim() || null };
      })
      .catch(() => ({ disponible: false, version: null })),
  ]);
  // Solo cuando la versión publicada es otra se verifica que Azure la sirva completa.
  const servida = front && front !== __APP_BUILD_ID__
    ? await verificarFrontendServido().catch(() => false)
    : true;
  return { front: servida ? front : null, backDisponible: back.disponible, back: back.version };
};

/** true cuando hay una versión nueva y frontend y backend ya terminaron de desplegarse. */
export function useActualizacionDisponible(): boolean {
  const [listo, setListo] = useState(false);

  useEffect(() => {
    if (import.meta.env.DEV) return undefined;
    let estado = estadoInicialCompuerta();
    let reloj: number | undefined;
    let activo = true;
    let enCurso = false;
    // Decisión tomada para cada versión en esta pestaña: se cuenta una sola vez.
    const decididos = new Map<string, boolean>();

    const revisar = async (): Promise<void> => {
      if (enCurso) return;
      enCurso = true;
      window.clearTimeout(reloj);
      const resultado = evaluarDespliegue(estado, await leerMuestra(), __APP_BUILD_ID__);
      enCurso = false;
      if (!activo) return;
      estado = resultado.estado;
      if (resultado.listo && resultado.clave) {
        if (!decididos.has(resultado.clave)) decididos.set(resultado.clave, puedeAvisar(resultado.clave));
        setListo(decididos.get(resultado.clave) === true);
      } else {
        setListo(false);
      }
      reloj = window.setTimeout(
        () => void revisar(),
        resultado.hayCambio && !resultado.listo ? INTERVALO_VERIFICANDO_MS : INTERVALO_NORMAL_MS,
      );
    };

    const alVolver = (): void => { if (document.visibilityState === 'visible') void revisar(); };
    // El aviso del backend por socket ya no muestra el mensaje: solo adelanta la comprobación.
    const alAvisar = (): void => { void revisar(); };

    void revisar();
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener(DEPLOYMENT_UPDATE_BROWSER_EVENT, alAvisar);
    return () => {
      activo = false;
      window.clearTimeout(reloj);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener(DEPLOYMENT_UPDATE_BROWSER_EVENT, alAvisar);
    };
  }, []);

  return listo;
}
