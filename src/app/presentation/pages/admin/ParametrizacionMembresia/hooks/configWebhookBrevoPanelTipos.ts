

/** Tipos, constantes y utilidades de ConfigWebhookBrevoPanel, separados del componente y de su hook. */
export type Config = {
  habilitado: boolean;
  eventosActivos: string[];
  eventosDisponibles: string[];
  maxEventosTraza: number;
  remitenteNombre: string;
  remitenteForzar: boolean;
  replyToEmail: string | null;
  replyToNombre: string | null;
  limitesTraza: { minimo: number; maximo: number };
  tokenConfigurado: boolean;
  tokenOrigen: 'BD' | 'ENV' | null;
  tokenUltimos: string | null;
  tokenGeneradoAt: string | null;
  rutaWebhook: string;
};


export const mensaje = (err: unknown, porDefecto: string) =>
  err instanceof Error ? err.message.replace(/^\[\d+\]\s*/, '') : porDefecto;

/** Parametrización del webhook de Brevo (solo superusuario). Si el backend responde 403 el panel no se muestra. */
/** Props del panel de webhook de Brevo: `open` indica si la sección está visible (dispara la carga). */

export type ConfigWebhookBrevoPanelProps = { open: boolean };
