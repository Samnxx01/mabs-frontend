import type { ClientProfile } from '@/types/common';

type Inputs = Partial<Record<'nombre_cliente' | 'apellido' | 'documentoIntentidad' | 'telefono' | 'fecha_nacimiento', string>>;
type Selecciones = Record<'genero' | 'tipoDeIntendidad' | 'nacionalidad' | 'prefijo' | 'paisId' | 'departamentoId' | 'ciudadId', string>;

/** Construye el contrato existente: un input vaciado no recupera silenciosamente su valor persistido. */
export function datosFormularioPerfil(profile: ClientProfile | null, inputs: Inputs, seleccion: Selecciones) {
  const valor = (key: keyof Inputs) => String(inputs[key] ?? profile?.[key] ?? '');
  return {
    nombre_cliente: valor('nombre_cliente').trim(), apellido: valor('apellido').trim(),
    documentoIntentidad: valor('documentoIntentidad'), telefono: valor('telefono'), fecha_nacimiento: valor('fecha_nacimiento'),
    genero: seleccion.genero, tipoDeIntendidad: seleccion.tipoDeIntendidad,
    paisId: seleccion.paisId || '1', departamentoId: seleccion.departamentoId, ciudadId: seleccion.ciudadId,
    ...(seleccion.nacionalidad ? { nacionalidad: seleccion.nacionalidad } : {}),
    ...(seleccion.prefijo ? { prefijo: seleccion.prefijo } : {}),
  };
}

/** Fecha civil para input date; mantiene el comportamiento sin desplazamiento por zona horaria. */
export const fechaPerfilParaInput = (value?: string): string => value?.split('T')[0] || '';
