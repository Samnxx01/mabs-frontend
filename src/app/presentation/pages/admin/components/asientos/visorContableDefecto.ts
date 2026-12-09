import type { VisorContable } from '@/app/services/inventarioService';

/** Respaldo cuando la parametrización no se puede leer, para que la pantalla siga consultando. */
export const visorContableDefecto = (hoy = new Date()): VisorContable => ({
  zonaNombre: 'Colombia',
  desfaseHorarioHoras: -5,
  aniosHaciaAtras: 5,
  periodoInicial: 'MES_ACTUAL',
  anioFijo: null,
  mesFijo: null,
  permitirTodoElAnio: true,
  totales: [
    { codigo: 'ASIENTOS', etiqueta: 'Asientos del periodo', visible: true, orden: 1 },
    { codigo: 'DEBITOS_CREDITOS', etiqueta: 'Débitos = créditos', visible: true, orden: 2 },
    { codigo: 'ENTRADAS_VALOR', etiqueta: 'Entradas a inventario', visible: true, orden: 3 },
    { codigo: 'SALIDAS_VALOR', etiqueta: 'Salidas de inventario', visible: true, orden: 4 },
    { codigo: 'SIN_CONTABILIZAR', etiqueta: 'Sin contabilizar', visible: true, orden: 5 },
  ],
  periodo: { anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 },
  anios: Array.from({ length: 6 }, (_, indice) => hoy.getFullYear() - indice),
});
