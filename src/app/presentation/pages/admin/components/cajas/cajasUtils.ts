import type { AutorizacionCaja, CatalogoCaja, ContenidoPoliticaCaja, ElementoAlcance, PoliticaCaja } from '@/app/services/cajasParametrizacionService';

export const mensajeError = (error: unknown, alterno: string): string => (error instanceof Error && error.message ? error.message : alterno);

export const fechaHora = (valor?: string | null): string => (valor ? new Date(valor).toLocaleString('es-CO') : '—');

/** ISO → valor de un input datetime-local (hora del navegador). */
export const aInputFecha = (valor: string | null): string => {
  if (!valor) return '';
  const fecha = new Date(valor);
  return new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const deInputFecha = (valor: string): string | null => (valor ? new Date(valor).toISOString() : null);

export const borradorPolitica = (catalogo: CatalogoCaja, base?: PoliticaCaja | null): ContenidoPoliticaCaja => ({
  nombre: base?.nombre ?? '',
  descripcion: base?.descripcion ?? '',
  estado: base?.estado ?? 'ACTIVO',
  // Una versión nueva rige desde ya, salvo que se programe.
  vigenciaDesde: null,
  vigenciaHasta: base?.vigenciaHasta && new Date(base.vigenciaHasta) > new Date() ? base.vigenciaHasta : null,
  prioridad: base?.prioridad ?? 0,
  alcance: structuredClone(base?.alcance ?? { sucursales: [], puntosVenta: [], roles: [], usuarios: [] }),
  reglas: structuredClone(base?.reglas ?? catalogo.defecto),
  motivoCambio: '',
});

/** Resumen del alcance de una política (sirve también para el panel de supervisores). */
export const resumenAlcance = (politica: { alcance?: Partial<PoliticaCaja['alcance']> | null }): string => {
  const { sucursales = [], puntosVenta = [], roles = [], usuarios = [] } = politica.alcance ?? {};
  const partes = [
    sucursales.length ? `${sucursales.length} sucursal(es)` : '',
    puntosVenta.length ? `${puntosVenta.length} punto(s) de venta` : '',
    roles.length ? `Roles: ${roles.join(', ')}` : '',
    usuarios.length ? `${usuarios.length} usuario(s)` : '',
  ].filter(Boolean);
  return partes.join(' · ') || 'General (todos)';
};

export const nombreDe = (lista: ElementoAlcance[], id: string): string => lista.find((e) => e.id === id)?.nombre ?? id;

export const estadoAutorizacion = (a: AutorizacionCaja, ahora = new Date()): string => {
  if (a.consumidaEn) return 'Usada';
  return new Date(a.venceEn) > ahora ? 'Disponible' : 'Vencida';
};

export const AYUDA_CAJAS = {
  title: 'Parametrización de cajas y cajeras',
  description: 'Define las reglas operativas de caja sin cambiar código.',
  details: [
    '0. En la pestaña Sucursales créalas, relaciona sus bodegas y luego asígnales los puntos de venta. Una caja solo abre turno si su sucursal está activa y vigente y tiene relacionada la bodega de la caja.',
    '1. Crea una política, elige a quién aplica (sucursal, punto de venta, rol, usuario) y ajusta sus reglas.',
    '2. Si varias aplican, gana la más específica (usuario, punto de venta, sucursal, rol) y luego la mayor prioridad. No se mezclan.',
    '3. Editar, activar o desactivar crea una versión nueva; el historial no se modifica.',
    '4. Sin una política vigente, el POS funciona sin restricciones adicionales.',
    '5. Si una operación exige supervisor, concede la autorización en su pestaña y la cajera reintenta.',
    'Apertura, cierre, venta y consultas ya se aplican en el POS. Arqueos, ingresos, retiros, entregas, anulaciones y devoluciones quedan parametrizados para cuando esas operaciones existan.',
  ],
};
