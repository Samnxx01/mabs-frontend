// Formato y búsqueda de los tiempos parametrizados de seguridad. Sin React ni HTTP.
import type { TiempoSeguridad } from '@/app/services/seguridadAlertasService';

/** Etiqueta legible, con singular o plural según la cantidad. */
export const etiquetaTiempo = (t: TiempoSeguridad): string => t.cantidad + ' ' + (t.unidad === 'HORAS' ? (t.cantidad === 1 ? 'hora' : 'horas') : (t.cantidad === 1 ? 'minuto' : 'minutos'));

/** Filtra por etiqueta, minutos u horas exactas. `consulta` debe venir en minúsculas. */
export const filtrarTiempos = (rows: TiempoSeguridad[], consulta: string): TiempoSeguridad[] =>
  rows.filter((t) => (etiquetaTiempo(t) + ' ' + t.minutos + ' minutos ' + (t.minutos % 60 === 0 ? t.minutos / 60 + ' horas' : '')).includes(consulta));
