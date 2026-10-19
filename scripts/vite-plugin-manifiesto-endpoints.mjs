/**
 * Plugin de Vite: mantiene AL DÍA, sin intervención manual, el manifiesto estático de endpoints por página
 * (`src/app/generated/endpointsPorVista.json`, ver `generar-manifiesto-endpoints.mjs`).
 *
 *  - al arrancar el servidor de desarrollo y al compilar (`buildStart`);
 *  - en desarrollo, cada vez que se crea, edita o borra un archivo de `src` (con espera de 1,5 s para agrupar
 *    guardados seguidos). Solo reescribe el JSON si el resultado cambió, así no provoca recargas en cadena.
 *
 * Nunca rompe el arranque ni el build: si el análisis falla, avisa y deja el manifiesto anterior.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generarManifiesto, SALIDA } from './generar-manifiesto-endpoints.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const ESPERA_MS = 1500;
const ES_CODIGO = /\.(tsx?|jsx?)$/;

const regenerar = (silencioso) => {
  try {
    return generarManifiesto({ silencioso });
  } catch (error) {
    console.warn(`[manifiesto-endpoints] No se pudo regenerar el manifiesto: ${error?.message || error}`);
    return null;
  }
};

export default function manifiestoEndpointsPlugin() {
  return {
    name: 'mabs-manifiesto-endpoints',

    buildStart() {
      regenerar(false);
    },

    configureServer(server) {
      let temporizador = null;
      const programar = (archivo) => {
        const ruta = path.resolve(archivo);
        // Solo código de src, y nunca el propio manifiesto generado.
        if (!ruta.startsWith(SRC) || ruta === SALIDA || !ES_CODIGO.test(ruta)) return;
        clearTimeout(temporizador);
        temporizador = setTimeout(() => {
          const resumen = regenerar(true);
          if (resumen?.cambio) console.log(`[manifiesto-endpoints] Manifiesto actualizado (${resumen.totalEndpoints} endpoints).`);
        }, ESPERA_MS);
      };
      server.watcher.on('change', programar);
      server.watcher.on('add', programar);
      server.watcher.on('unlink', programar);
    },
  };
}
