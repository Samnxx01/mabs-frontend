import type { BrowserAgent } from '@newrelic/browser-agent/loaders/browser-agent';

const env = import.meta.env;

// La telemetría remota solo se inicia en builds no locales. En localhost el
// beacon de New Relic puede ser bloqueado por CORS y ensucia la consola sin
// aportar información sobre las llamadas reales al API de desarrollo.
const localDevelopment = env.DEV
  || (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname));
const enabled = env.VITE_NEW_RELIC_ENABLED === 'true' && !localDevelopment;
const licenseKey = env.VITE_NEW_RELIC_BROWSER_LICENSE_KEY?.trim();
const applicationID = env.VITE_NEW_RELIC_BROWSER_APPLICATION_ID?.trim();
const allowedOrigins = (env.VITE_NEW_RELIC_DISTRIBUTED_TRACING_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const configurado = Boolean(enabled && licenseKey && applicationID);

const opcionesAgente = (): ConstructorParameters<typeof BrowserAgent>[0] => ({
      init: {
        distributed_tracing: {
          enabled: true,
          cors_use_newrelic_header: true,
          cors_use_tracecontext_headers: true,
          allowed_origins: allowedOrigins,
        },
        browser_consent_mode: { enabled: false },
        ajax: {
          enabled: true,
          deny_list: ['bam.nr-data.net'],
        },
        performance: {
          capture_detail: false,
          capture_marks: false,
          capture_measures: true,
        },
        jserrors: { enabled: true },
        metrics: { enabled: true },
        page_view_timing: { enabled: true },
        soft_navigations: { enabled: true },
        session_trace: {
          enabled: env.VITE_NEW_RELIC_SESSION_TRACE_ENABLED === 'true',
        },
        session_replay: {
          enabled: env.VITE_NEW_RELIC_SESSION_REPLAY_ENABLED === 'true',
          block_selector: '[data-newrelic-block]',
          mask_text_selector: '*',
          sampling_rate: 10,
          error_sampling_rate: 100,
        },
        privacy: {
          cookies_enabled: true,
        },
      },
      info: {
        beacon: env.VITE_NEW_RELIC_BEACON || 'bam.nr-data.net',
        errorBeacon: env.VITE_NEW_RELIC_ERROR_BEACON || 'bam.nr-data.net',
        licenseKey: licenseKey as string,
        applicationID: applicationID as string,
        sa: 1,
      },
      loader_config: {
        accountID: env.VITE_NEW_RELIC_ACCOUNT_ID?.trim(),
        trustKey: env.VITE_NEW_RELIC_TRUST_KEY?.trim(),
        agentID: env.VITE_NEW_RELIC_AGENT_ID?.trim() || applicationID,
        licenseKey: licenseKey as string,
        applicationID: applicationID as string,
      },
});

// El agente pesa cerca de una cuarta parte del arranque: se descarga aparte para no retrasar el primer pintado.
// Lo que se reporte antes de que llegue queda en cola.
const MAXIMO_EN_COLA = 50;
const enCola: Array<(agente: BrowserAgent) => void> = [];
let agente: BrowserAgent | null = null;
let carga: Promise<void> | null = null;

const cargarAgente = (): Promise<void> => {
  carga ??= import('@newrelic/browser-agent/loaders/browser-agent')
    .then(({ BrowserAgent: Agente }) => {
      agente = new Agente(opcionesAgente());
      for (const accion of enCola.splice(0)) accion(agente);
    })
    .catch(() => {
      enCola.length = 0;
      console.warn('[New Relic Browser] No se pudo descargar el agente.');
    });
  return carga;
};

const conAgente = (accion: (listo: BrowserAgent) => void): void => {
  if (!configurado) return;
  if (agente) {
    accion(agente);
    return;
  }
  if (enCola.length < MAXIMO_EN_COLA) enCola.push(accion);
  void cargarAgente();
};

if (configurado) void cargarAgente();

/**
 * Registra atributos globales del entorno/despliegue en toda la telemetría del navegador
 * (PageView, PageAction, JavaScriptError, etc.). Permite filtrar en NRQL con:
 *   SELECT * FROM JavaScriptError WHERE environment = 'production'
 */
export function registrarEntornoNewRelic(): void {
  if (!configurado) {
    if (enabled) console.warn('[New Relic Browser] Agente no disponible: no se registran atributos de entorno.');
    return;
  }

  conAgente((listo) => {
    listo.setCustomAttribute('environment', env.VITE_APP_ENV || env.MODE || 'unknown');
    listo.setCustomAttribute('configuredHost', env.VITE_APP_HOST || 'unknown');
    listo.setCustomAttribute('browserHostname', window.location.hostname);
    listo.setCustomAttribute('browserOrigin', window.location.origin);
    listo.setCustomAttribute('releaseSha', env.VITE_RELEASE_SHA || 'unknown');
    listo.setCustomAttribute('releaseBranch', env.VITE_RELEASE_BRANCH || 'unknown');
  });
}

/**
 * Evento personalizado PageAction para peticiones que superan el umbral de lentitud.
 * Consultable en New Relic con:
 *   SELECT * FROM PageAction WHERE actionName = 'PeticionLentaFrontend'
 */
export function reportarPeticionLentaFrontend(
  atributos: Record<string, string | number | boolean>,
): void {
  conAgente((listo) => listo.addPageAction('PeticionLentaFrontend', atributos));
}

export function reportarErrorFrontend(
  error: unknown,
  atributos: Record<string, string | number | boolean> = {},
): void {
  const normalizedError = error instanceof Error
    ? error
    : new Error(typeof error === 'string' ? error : 'Error desconocido en frontend');

  conAgente((listo) => listo.noticeError(normalizedError, atributos));
}

if (enabled && (!licenseKey || !applicationID)) {
  console.warn(
    '[New Relic Browser] Configuración incompleta: defina '
    + 'VITE_NEW_RELIC_BROWSER_LICENSE_KEY y VITE_NEW_RELIC_BROWSER_APPLICATION_ID.',
  );
}
