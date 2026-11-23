import { type NewRelicConfig } from '@/app/services/seguridadAlertasService';

/** Tipos, constantes y utilidades de ParametrizacionSeguridadAlertas, separados del componente y de su hook. */
export const SIN_FLECHAS = '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

export const IP_RE = /^(?:(?:d{1,3}.){3}d{1,3}|[0-9a-fA-F:]+:[0-9a-fA-F:]*)$/;

export const CORREO_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;


export const EVENTOS_NEW_RELIC: Array<{ clave: keyof NewRelicConfig; titulo: string; detalle: string; evento: string }> = [
  { clave: 'enviarEventosSeguridad', titulo: 'Rechazos de seguridad', detalle: 'CSRF, origen no autorizado, ruta sin registro, archivos fuera de límite.', evento: 'EventoSeguridad' },
  { clave: 'enviarEventosLimite', titulo: 'Límites excedidos', detalle: 'Cada vez que un limitador bloquea una petición.', evento: 'RateLimitExcedido' },
  { clave: 'enviarEventosAlerta', titulo: 'Alertas por accesos repetidos', detalle: 'Ráfagas de 401/403 desde una misma IP o usuario.', evento: 'SecurityAccessDeniedBurst' },
];
