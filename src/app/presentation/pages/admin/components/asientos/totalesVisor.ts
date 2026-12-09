import type { AsientosPage, CodigoTotalVisor, TotalVisorContable, VistaAsientos } from '@/app/services/inventarioService';
import { money, qty } from '../hooks/configComprobanteTipos';

type Calculo = { vistas: VistaAsientos[]; valor: (pagina: AsientosPage) => string };

const AMBAS: VistaAsientos[] = ['asientos', 'ingresos'];

const CALCULOS: Record<CodigoTotalVisor, Calculo> = {
  ASIENTOS: { vistas: AMBAS, valor: (p) => String(p.total) },
  DEBITOS_CREDITOS: { vistas: AMBAS, valor: (p) => money(p.resumen.totalAsientos) },
  ENTRADAS_VALOR: { vistas: ['asientos'], valor: (p) => money(p.resumen.valorEntrada || 0) },
  SALIDAS_VALOR: { vistas: ['asientos'], valor: (p) => money(p.resumen.valorSalida || 0) },
  ENTRADAS_CANTIDAD: { vistas: ['asientos'], valor: (p) => qty(p.resumen.cantidadEntrada || 0) },
  SALIDAS_CANTIDAD: { vistas: ['asientos'], valor: (p) => qty(p.resumen.cantidadSalida || 0) },
  SIN_CONTABILIZAR: { vistas: ['ingresos'], valor: (p) => String(p.pendientes.length) },
};

/** Totales a pintar: solo los visibles que aplican a la vista, en el orden y con la etiqueta parametrizados. */
export const totalesDelPeriodo = (totales: TotalVisorContable[], vista: VistaAsientos, pagina: AsientosPage) =>
  totales
    .filter((total) => total.visible && CALCULOS[total.codigo]?.vistas.includes(vista))
    .sort((a, b) => a.orden - b.orden)
    .map((total) => ({ codigo: total.codigo, titulo: total.etiqueta, valor: CALCULOS[total.codigo].valor(pagina) }));
