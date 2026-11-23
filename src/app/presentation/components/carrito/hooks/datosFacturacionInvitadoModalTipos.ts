import { DATOS_FACTURACION_INVITADO_KEY } from '@/app/utils/billingStorageKey';

/** Tipos, constantes y utilidades de DatosFacturacionInvitadoModal, separados del componente y de su hook. */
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


export interface FacturacionDraft {
  terceroId: string;
  tipoPersona: TipoPersonaFacturacion;
  tipoDocumento: string;
  numeroDocumento: string;
  nombreCompleto: string;
  dv: string;
  razonSocial: string;
  email: string;
  telefono: string;
  direccion: string;
  ciudad: string;
  departamento: string;
  ciudadId: string;
  departamentoId: string;
  pais: 'CO';
}


export const INITIAL_DRAFT: FacturacionDraft = {
  terceroId: '',
  tipoPersona: 'NATURAL',
  tipoDocumento: '',
  numeroDocumento: '',
  nombreCompleto: '',
  dv: '',
  razonSocial: '',
  email: '',
  telefono: '',
  direccion: '',
  ciudad: '',
  departamento: '',
  ciudadId: '',
  departamentoId: '',
  pais: 'CO',
};


export interface TipoDocumentoCatalogo {
  id: string;
  codigo: string;
  nombre: string;
  validacion: ValidacionDocumento;
}


export interface ValidacionDocumento {
  minLength: number;
  maxLength: number;
  soloNumeros: boolean;
  descripcion: string;
}


export interface CiudadCatalogo {
  ciudadId: string;
  nombre: string;
}


export interface DepartamentoCatalogo {
  departamentoId: string;
  nombre: string;
  ciudades: CiudadCatalogo[];
}


export interface FacturacionCatalogos {
  tiposDocumento: TipoDocumentoCatalogo[];
  departamentos: DepartamentoCatalogo[];
}

/**
 * Progreso del formulario (datos + verificación de identidad por código) para sobrevivir a que el
 * usuario salga a su correo y vuelva: el mini carrito o la página pueden desmontar el modal y,
 * sin esto, se perdería el documento y el código ya solicitado.
 */

export const PROGRESO_FACTURACION_KEY = 'mabs:facturacion-modal-progreso';


export interface ProgresoFacturacion {
  draft: FacturacionDraft;
  requiereVerificacion: boolean;
  correoEnmascarado: string;
  codigoEnviado: boolean;
  terceroEncontrado: boolean;
  bloqueadoPorPerfilCliente: boolean;
}


export const leerProgresoFacturacion = (): ProgresoFacturacion | null => {
  try {
    const saved = sessionStorage.getItem(PROGRESO_FACTURACION_KEY);
    return saved ? (JSON.parse(saved) as ProgresoFacturacion) : null;
  } catch {
    return null;
  }
};


export const limpiarProgresoFacturacion = (): void => {
  try {
    sessionStorage.removeItem(PROGRESO_FACTURACION_KEY);
  } catch {
    /* sessionStorage no disponible */
  }
};


export const esDocumentoEmpresa =(tipo: TipoDocumentoCatalogo): boolean => {
  const texto = `${tipo.codigo} ${tipo.nombre}`.toUpperCase();
  return texto.includes('NIT') || tipo.codigo === '31';
};


export const readDatosFacturacionInvitado = (): DatosFacturacionInvitado | null => {
  const saved = sessionStorage.getItem(DATOS_FACTURACION_INVITADO_KEY);
  if (!saved) return null;
  try {
    return JSON.parse(saved) as DatosFacturacionInvitado;
  } catch {
    sessionStorage.removeItem(DATOS_FACTURACION_INVITADO_KEY);
    return null;
  }
};


export interface DatosFacturacionInvitadoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onContinue: (datosFacturacion: DatosFacturacionInvitado) => Promise<void> | void;
  /** Si false (default), no lee ni guarda tercero en sessionStorage. */
  persistDraft?: boolean;
  initialData?: Partial<DatosFacturacionInvitado> | null;
}
