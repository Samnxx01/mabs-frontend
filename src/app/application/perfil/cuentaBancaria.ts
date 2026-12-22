/** Tipos, constantes y utilidades de CuentaBancariaForm, separados del componente y de su hook. */
export interface TipoDocumento {
    iud: string;
    nombreDocumento: string;
}


export interface CuentaBancariaFormProps {
    token?: string;
}


export interface FormState {
    nombre_titular: string;
    tipo_documento: string;
    numero_documento: string;
    banco: string;
    /** Referencia (iud) del banco elegido en el catálogo único; solo identifica la opción del selector, no se envía al servidor. */
    banco_ref: string;
    /** ID de banco en Wompi (vacío si el banco aún no tiene equivalencia). */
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
    banco_ref: '',
    banco_codigo: '',
    tipo_cuenta_codigo: 'AHORROS',
    numero_cuenta: '',
    correo_titular: '',
    telefono_titular: '',
    es_principal: true,
    permite_pago_automatico: false,
};


/** Nombre legible de un banco del catálogo: el nombre corto si existe (la razón social SFC suele ser muy larga). */
export const nombreBancoVisible = (banco: { nombre: string; nombreCorto?: string | null }): string =>
    (banco.nombreCorto || banco.nombre || '').trim();


/** Clave comparable de un nombre de banco (sin tildes, mayúsculas, sin puntuación) para reconocer cuentas guardadas sin ID de Wompi. */
export const claveBanco = (texto: string): string =>
    String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();

export function datosCuenta(form: FormState, bancoSeleccionado: {
    nombre: string; nombreCorto?: string | null; wompiBankId?: string | null;
} | null) {
    return {
        nombre_titular: form.nombre_titular.trim(),
        numero_documento: form.numero_documento.trim(),
        banco: bancoSeleccionado ? nombreBancoVisible(bancoSeleccionado) : form.banco.trim(),
        banco_codigo: bancoSeleccionado?.wompiBankId || form.banco_codigo.trim() || undefined,
        tipo_cuenta_codigo: form.tipo_cuenta_codigo,
        numero_cuenta: form.numero_cuenta.replace(/\s+/g, ''),
        correo_titular: form.correo_titular.trim() || undefined,
        telefono_titular: form.telefono_titular.trim() || undefined,
        tipo_documento: form.tipo_documento || undefined,
        es_principal: form.es_principal,
        permite_pago_automatico: form.permite_pago_automatico,
    };
}
