export interface InventarioInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  scopes: string[];
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface GobernanzaInvalidadaEvent {
  eventId: string;
  occurredAt: string;
  scopes: Array<'reglas' | 'herencias' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface PedidosAprobadosInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  scopes: string[];
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface NivelesReferidoInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  /** 'niveles' = generaciones y porcentajes · 'alcance' = permisos ver/editar/total de un tenant. */
  scopes: Array<'niveles' | 'alcance' | string>;
  alcance: 'GLOBAL' | 'TENANT_SUPERADMIN' | 'TENANT_GLOBAL' | string;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface MembresiaInvalidadaEvent {
  eventId: string;
  occurredAt: string;
  /** 'mi-membresia' = cambió la membresía del usuario (activación, renovación, vencimiento, estado). */
  scopes: Array<'mi-membresia' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface ComisionesInvalidadasEvent {
  eventId?: string;
  occurredAt?: string;
  /** 'comisiones' = se creó, activó o pagó una comisión del usuario · 'referidos' = puede haber cambiado su red. */
  scopes: Array<'comisiones' | 'referidos' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface PagosMembresiaInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  /** 'pagos-membresia' = cambió una auditoría de pago de membresía (auditoriapagos o auditoriapagoscheck). */
  scopes: Array<'pagos-membresia' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}

export interface CorporativoInvalidadoEvent {
  eventId: string;
  occurredAt: string;
  scopes: Array<'representantes' | 'sociedades' | 'sectores' | 'perfil' | string>;
  method: string;
  resource: string;
  changedBy: string | null;
}
