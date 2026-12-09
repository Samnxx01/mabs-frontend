import type { DestinoReplica, TenantDbConfig } from '@/app/services/tenantDbService';

/**
 * Reglas puras de la pantalla de destinos de réplica (BD productiva → BD backup).
 * Reflejan, de forma conservadora, las que el backend exige al guardar: el servidor siempre revalida.
 */

/** Caracteres que MongoDB no admite en el nombre de una base de datos. */
const NOMBRE_INVALIDO = /[/\\. "$*<>:|?\0]/;
const RESERVADAS = ['admin', 'local', 'config'];

export interface ErroresDestino {
  origen?: string;
  destino?: string;
  nombre?: string;
}

export interface ResultadoValidacionDestinos {
  valido: boolean;
  errores: ErroresDestino[];
  /** Mensaje de nivel lista (p. ej. orígenes repetidos); la fila afectada también lleva su error. */
  global?: string;
}

/** Una conexión se trata como productiva si el nombre de su base contiene «prod» (misma regla que el backend sin marca explícita). */
export const esConexionProductivaUi = (config: Pick<TenantDbConfig, 'dbName'>): boolean => /prod/i.test(config.dbName || '');

/** Nombre sugerido para la BD backup: la BD productiva más el sufijo «-replica», solo con caracteres válidos. */
export const nombreBackupSugerido = (dbName: string): string => `${dbName}-replica`.replace(/[^A-Za-z0-9_-]/g, '-');

/** Conexiones que pueden recibir la BD backup: activas, no productivas y distintas del origen elegido. */
export const opcionesDestino = (configs: TenantDbConfig[], origenId: string): TenantDbConfig[] =>
  configs.filter((c) => c.iud !== origenId && !esConexionProductivaUi(c));

const etiqueta = (c: TenantDbConfig | undefined): string => (c ? `${c.poolName} / ${c.dbName}` : '—');

/** Texto de vista previa: qué se lee y dónde se escribirá. */
export function vistaPreviaDestino(destino: DestinoReplica, configs: TenantDbConfig[]): string | null {
  const origen = configs.find((c) => c.iud === destino.origenId);
  const dest = configs.find((c) => c.iud === destino.destinoId);
  if (!origen || !dest || !destino.backupDbName.trim()) return null;
  return `${etiqueta(origen)} (solo lectura) → cluster de «${dest.poolName}» / BD nueva «${destino.backupDbName.trim()}»`;
}

/** Valida la lista completa antes de guardar o de permitir activar el interruptor. */
export function validarDestinosUi(destinos: DestinoReplica[], configs: TenantDbConfig[]): ResultadoValidacionDestinos {
  const nombresRegistrados = new Set(configs.map((c) => c.dbName.toLowerCase()));
  const origenesVistos = new Set<string>();
  let global: string | undefined;

  const errores = destinos.map((d): ErroresDestino => {
    const error: ErroresDestino = {};
    const origen = configs.find((c) => c.iud === d.origenId);
    const destino = configs.find((c) => c.iud === d.destinoId);
    const nombre = d.backupDbName.trim();

    if (!origen) error.origen = 'Elige la BD productiva (origen).';
    else if (origenesVistos.has(origen.iud)) {
      error.origen = 'Este origen ya tiene un destino: usa uno solo por BD productiva.';
      global = 'Hay orígenes repetidos.';
    } else origenesVistos.add(origen.iud);

    if (!destino) error.destino = 'Elige la conexión destino.';
    else if (destino.iud === d.origenId) error.destino = 'El destino no puede ser el mismo origen.';
    else if (esConexionProductivaUi(destino)) error.destino = 'Una conexión productiva no puede ser destino.';

    if (!nombre) error.nombre = 'Define el nombre de la BD backup.';
    else if (nombre.length > 128) error.nombre = 'Máximo 128 caracteres.';
    else if (NOMBRE_INVALIDO.test(nombre)) error.nombre = 'Contiene caracteres que MongoDB no admite (espacio, punto, / \\ $ * < > : | ?).';
    else if (RESERVADAS.includes(nombre.toLowerCase())) error.nombre = 'Es una base reservada de MongoDB.';
    else if (nombresRegistrados.has(nombre.toLowerCase())) error.nombre = 'Coincide con una base ya registrada: usa un nombre nuevo.';

    return error;
  });

  return { valido: errores.every((e) => !e.origen && !e.destino && !e.nombre), errores, global };
}
