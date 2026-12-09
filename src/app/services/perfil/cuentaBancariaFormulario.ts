import type { BankAccount, WompiBankCatalogItem } from '@/types/common';
import type { FormState } from '@/app/types/perfil/cuentaBancaria';

/** Convierte el borrador al contrato HTTP existente sin transportar estado de React. */
export function payloadCuentaBancaria(form: FormState, bancos: WompiBankCatalogItem[]) {
  const banco = bancos.find(item => item.wompiBankId === form.banco_codigo);
  return {
    ...form, nombre_titular: form.nombre_titular.trim(), numero_documento: form.numero_documento.trim(),
    banco: banco?.nombre || form.banco.trim(), banco_codigo: banco?.wompiBankId || form.banco_codigo.trim() || undefined,
    numero_cuenta: form.numero_cuenta.replace(/\s+/g, ''), correo_titular: form.correo_titular.trim() || undefined,
    telefono_titular: form.telefono_titular.trim() || undefined, tipo_documento: form.tipo_documento || undefined,
  };
}

/** Preserva el mapeo de edicion de cuentas, incluidos fallbacks del catalogo legacy. */
export function formularioCuentaBancaria(cuenta: BankAccount, bancos: WompiBankCatalogItem[]): FormState {
  const tipoDocumentoId = typeof cuenta.tipo_documento === 'object' ? (cuenta.tipo_documento?._id || cuenta.tipo_documento?.iud || '') : '';
  const banco = bancos.find(item => item.wompiBankId === cuenta.banco_codigo);
  return {
    nombre_titular: cuenta.nombre_titular || '', tipo_documento: tipoDocumentoId, numero_documento: cuenta.numero_documento || '',
    banco: banco?.nombre || cuenta.banco || '', banco_codigo: banco?.wompiBankId || cuenta.banco_codigo || '',
    tipo_cuenta_codigo: cuenta.tipo_cuenta_codigo || 'AHORROS', numero_cuenta: cuenta.numero_cuenta || '',
    correo_titular: cuenta.correo_titular || '', telefono_titular: cuenta.telefono_titular || '',
    es_principal: !!cuenta.es_principal, permite_pago_automatico: !!cuenta.permite_pago_automatico,
  };
}
