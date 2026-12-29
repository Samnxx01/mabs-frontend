/**
 * Mapeo y textos puros del estado de reseteo de una secuencia de venta (sin React, HTTP ni storage).
 * Traduce la respuesta de GET /api/billing/facturacion-soporte-documento/{codigo}/estado-reseteo a datos de pantalla:
 * lo registrado en DIAN por ambiente (sandbox = HABILITACION, producción), el ciclo, el bloqueo y el historial.
 * EN: Pure mapping and labels for a sales sequence reset status.
 */

export type AmbienteDian = 'HABILITACION' | 'PRODUCCION';

export interface ResolucionDian {
  numeroResolucion: string;
  prefijo: string;
  rangoDesde: number;
  rangoHasta: number;
  vigenciaHasta: string | null;
  modoNumeracion: string;
}

export interface AmbienteReseteo {
  ambiente: AmbienteDian;
  etiqueta: string;
  activo: boolean;
  configurado: boolean;
  resolucion: ResolucionDian | null;
  facturas: { registradas: number; aceptadas: number; ultimoNumero: string | null; ultimoEstado: string | null };
  ciclo: { completo: boolean; ultimoNumero: number | null; restantes: number | null } | null;
}

export interface ItemHistorialReseteo {
  ciclo: number;
  fecha: string | null;
  usuario: string;
  contadorAnterior: number;
  archivadas: number;
  origen: 'INDIVIDUAL' | 'LOTE';
  ambiente: AmbienteDian | null;
}

export interface EstadoReseteoSecuencia {
  codigo: string;
  esFacturaElectronica: boolean;
  /** Ambiente elegido en la secuencia; null = sigue la Configuración DIAN activa. */
  ambienteSecuencia: AmbienteDian | null;
  /** Ambiente de la Configuración DIAN activa (con ella se firma y se envía). */
  ambienteConfiguracion: AmbienteDian | null;
  reseteoPermitido: boolean;
  motivoBloqueo: string | null;
  ambientes: AmbienteReseteo[];
  historial: ItemHistorialReseteo[];
}

/** Etiqueta visible por ambiente: HABILITACION es el sandbox de la DIAN. */
export const ETIQUETA_AMBIENTE: Record<AmbienteDian, string> = { HABILITACION: 'Sandbox (habilitación)', PRODUCCION: 'Producción' };

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);
const numONull = (v: unknown): number | null => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
const txt = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const ambienteValido = (v: unknown): AmbienteDian | null => (v === 'HABILITACION' || v === 'PRODUCCION' ? v : null);

/** Traduce un registro de auditoría de reseteo (historial o auditoría general). */
export function mapearItemHistorial(raw: unknown): ItemHistorialReseteo {
  const h = obj(raw);
  const fe = obj(h.facturaElectronica);
  return {
    ciclo: num(h.ciclo),
    fecha: h.createdAt ? txt(h.createdAt) : null,
    // Solo el nombre de quien reseteó (nunca correo); el backend lo anexa como usuarioNombre.
    usuario: txt(h.usuarioNombre) || (h.usuarioId ? 'Usuario sin nombre registrado' : 'Sistema'),
    contadorAnterior: num(h.contadorAnterior),
    archivadas: num(h.emisionesArchivadas) + num(h.emisionesLegacyArchivadas),
    origen: h.origen === 'LOTE' ? 'LOTE' : 'INDIVIDUAL',
    ambiente: ambienteValido(fe.ambiente),
  };
}

/** Registro de la auditoría general: añade el tipo de secuencia. */
export interface ItemAuditoriaReseteo extends ItemHistorialReseteo {
  codigo: string;
  nombreTipo: string;
}

/** Página de la auditoría general de reseteos. */
export interface PaginaAuditoriaReseteos {
  items: ItemAuditoriaReseteo[];
  total: number;
  page: number;
  limit: number;
  paginas: number;
}

/** Traduce la respuesta de GET .../auditoria-reseteos. */
export function mapearAuditoriaReseteos(data: unknown): PaginaAuditoriaReseteos {
  const d = obj(data);
  const items = (Array.isArray(d.items) ? d.items : []).map((raw) => {
    const h = obj(raw);
    return { ...mapearItemHistorial(raw), codigo: txt(h.codigoConfig), nombreTipo: txt(h.nombreTipo) || txt(h.codigoConfig) };
  });
  const limit = Math.max(1, num(d.limit) || 50);
  const total = num(d.total);
  return { items, total, page: Math.max(1, num(d.page) || 1), limit, paginas: Math.max(1, Math.ceil(total / limit)) };
}

/** Traduce la respuesta del backend; tolera campos ausentes. */
export function mapearEstadoReseteo(data: unknown): EstadoReseteoSecuencia {
  const d = obj(data);
  const ambientes = (Array.isArray(d.ambientes) ? d.ambientes : []).flatMap((raw): AmbienteReseteo[] => {
    const a = obj(raw);
    const ambiente = ambienteValido(a.ambiente);
    if (!ambiente) return [];
    const r = a.resolucion ? obj(a.resolucion) : null;
    const f = obj(a.facturas);
    const c = a.ciclo ? obj(a.ciclo) : null;
    return [{
      ambiente,
      etiqueta: ETIQUETA_AMBIENTE[ambiente],
      activo: a.activo === true,
      configurado: Boolean(a.configuracion),
      resolucion: r ? {
        numeroResolucion: txt(r.numeroResolucion), prefijo: txt(r.prefijo), rangoDesde: num(r.rangoDesde), rangoHasta: num(r.rangoHasta),
        vigenciaHasta: r.vigenciaHasta ? txt(r.vigenciaHasta) : null, modoNumeracion: txt(r.modoNumeracion) || 'CONSECUTIVO',
      } : null,
      facturas: {
        registradas: num(f.registradas), aceptadas: num(f.aceptadas),
        ultimoNumero: f.ultimoNumero ? txt(f.ultimoNumero) : null, ultimoEstado: f.ultimoEstado ? txt(f.ultimoEstado) : null,
      },
      ciclo: c ? { completo: c.completo === true, ultimoNumero: numONull(c.ultimoNumero), restantes: numONull(c.restantes) } : null,
    }];
  });
  const historial = (Array.isArray(d.historial) ? d.historial : []).map(mapearItemHistorial);
  return {
    codigo: txt(d.codigo),
    esFacturaElectronica: d.esFacturaElectronica === true,
    ambienteSecuencia: ambienteValido(d.ambienteSecuencia),
    ambienteConfiguracion: ambienteValido(d.ambienteConfiguracion),
    reseteoPermitido: d.reseteoPermitido !== false,
    motivoBloqueo: d.motivoBloqueo ? txt(d.motivoBloqueo) : null,
    ambientes,
    historial,
  };
}

/** Valor del selector de ambiente de la secuencia ('' = seguir la Configuración DIAN activa). */
export type OpcionAmbienteSecuencia = '' | AmbienteDian;

/** Opciones del selector; la primera dice cuál es el ambiente de la configuración activa. */
export function opcionesAmbienteSecuencia(ambienteConfiguracion: AmbienteDian | null): Array<{ valor: OpcionAmbienteSecuencia; etiqueta: string }> {
  const activa = ambienteConfiguracion ? ETIQUETA_AMBIENTE[ambienteConfiguracion] : 'sin configuración activa';
  return [
    { valor: '', etiqueta: `Seguir la Configuración DIAN activa (${activa})` },
    { valor: 'HABILITACION', etiqueta: ETIQUETA_AMBIENTE.HABILITACION },
    { valor: 'PRODUCCION', etiqueta: ETIQUETA_AMBIENTE.PRODUCCION },
  ];
}

/**
 * Aviso cuando el ambiente elegido en la secuencia no es el de la Configuración DIAN activa: en ese caso la emisión de
 * facturas electrónicas con esta secuencia se rechaza (la firma y el envío salen de la configuración activa).
 */
export function avisoAmbienteSecuencia(e: Pick<EstadoReseteoSecuencia, 'ambienteSecuencia' | 'ambienteConfiguracion'>): string | null {
  if (!e.ambienteSecuencia || e.ambienteSecuencia === e.ambienteConfiguracion) return null;
  const activa = e.ambienteConfiguracion ? ETIQUETA_AMBIENTE[e.ambienteConfiguracion] : 'ningún ambiente';
  return `La secuencia está en ${ETIQUETA_AMBIENTE[e.ambienteSecuencia]} y la Configuración DIAN activa es de ${activa}: `
    + 'mientras no coincidan, esta secuencia no emitirá facturas electrónicas.';
}

/** Texto del ciclo de un ambiente (solo el activo lo mide). */
export function textoCiclo(a: AmbienteReseteo): string {
  if (!a.resolucion) return 'Sin resolución enlazada a esta secuencia.';
  if (!a.ciclo) return 'Ciclo medido solo en el ambiente activo.';
  if (a.ciclo.completo) return `Ciclo completo: llegó al número ${a.resolucion.rangoHasta}.`;
  return `Va en el número ${a.ciclo.ultimoNumero ?? 'ninguno'} de ${a.resolucion.rangoHasta} (faltan ${a.ciclo.restantes ?? '—'}).`;
}
