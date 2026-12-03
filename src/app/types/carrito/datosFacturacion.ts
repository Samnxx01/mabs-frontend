/** Datos de facturación del comprador. Movidos tal cual desde el modal (que ahora los reexporta). */
export type TipoPersonaFacturacion = 'NATURAL' | 'JURIDICA';


export interface DatosFacturacionBase {
  terceroId?: string;
  /** true: aplica solo a esta factura y no reemplaza el tercero registrado del usuario. */
  esTerceroAlterno?: boolean;
  tipoPersona: TipoPersonaFacturacion;
  tipoDocumento: string;
  numeroDocumento: string;
  email: string;
  telefono: string;
  direccion: string;
  ciudad: string;
  departamento: string;
  ciudadId: string;
  departamentoId: string;
  pais: 'CO';
}


export interface DatosFacturacionNatural extends DatosFacturacionBase {
  tipoPersona: 'NATURAL';
  nombreCompleto: string;
}


export interface DatosFacturacionJuridica extends DatosFacturacionBase {
  tipoPersona: 'JURIDICA';
  dv: string;
  razonSocial: string;
}


export type DatosFacturacionInvitado = DatosFacturacionNatural | DatosFacturacionJuridica;
