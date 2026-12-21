import type { CobroComision, ResumenCobro } from '@/app/services/cobroComisionesService';

/** Texto bajo el botón: cuánto hay disponible y qué falta para poder cobrar. */
export function explicarCobro({ motivo, cuenta, disponible, montoMinimo, faltante, cobros }: ResumenCobro, dinero: (valor: number) => string): string {
  if (motivo === 'EN_REVISION') {
    const abierto = cobros.find(cobro => cobro.estado === 'SOLICITADO');
    return abierto ? `Cobro de ${dinero(abierto.monto)} en revisión` : 'Tienes un cobro en revisión';
  }
  if (motivo === 'MONTO_INSUFICIENTE') return `Tienes ${dinero(disponible)}. Te faltan ${dinero(faltante)} para el mínimo de ${dinero(montoMinimo ?? 0)}`;
  if (motivo === 'SIN_PERFIL') return 'Completa Información Personal en tu perfil' + (cuenta ? ' para cobrar' : ' y registra una cuenta bancaria para cobrar');
  if (motivo === 'SIN_CUENTA') return `Tienes ${dinero(disponible)}. Registra tu cuenta bancaria para cobrar`;
  return `Disponible: ${dinero(disponible)}`;
}

/** Cobro que estaba en revisión y ya fue resuelto, para avisar al usuario; null si no cambió ninguno. */
export function cobroResuelto(antes: ResumenCobro | null, ahora: ResumenCobro): CobroComision | null {
  const abierto = antes?.cobros.find(cobro => cobro.estado === 'SOLICITADO');
  const actual = abierto && ahora.cobros.find(cobro => cobro.id === abierto.id);
  return actual && actual.estado !== 'SOLICITADO' ? actual : null;
}
