

/** Tipos, constantes y utilidades de CuentaBancariaForm, separados del componente y de su hook. */
export interface TipoDocumento {
    iud: string;
    nombreDocumento: string;
}


export interface CuentaBancariaFormProps {
    token?: string;
    /** Identidad estable de cuenta/rama; renovar credenciales de esa misma identidad no descarta el borrador. */
    scopeKey?: string;
}


export interface FormState {
    nombre_titular: string;
    tipo_documento: string;
    numero_documento: string;
    banco: string;
    banco_codigo: string;
    tipo_cuenta_codigo: 'AHORROS' | 'CORRIENTE';
    numero_cuenta: string;
    correo_titular: string;
    telefono_titular: string;
    es_principal: boolean;
    permite_pago_automatico: boolean;
}


export const EMPTY_FORM: FormState = {
    nombre_titular: '',
    tipo_documento: '',
    numero_documento: '',
    banco: '',
    banco_codigo: '',
    tipo_cuenta_codigo: 'AHORROS',
    numero_cuenta: '',
    correo_titular: '',
    telefono_titular: '',
    es_principal: true,
    permite_pago_automatico: false,
};


