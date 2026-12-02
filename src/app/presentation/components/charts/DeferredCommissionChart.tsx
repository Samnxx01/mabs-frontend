import Precarga from '@/app/presentation/components/common/Precarga';
import { lazy, Suspense } from 'react';
import type { EChartsReactProps } from 'echarts-for-react';

const CommissionChart = lazy(() => import('./CommissionChart'));

// Mounted only by KPI screens that already have chart data; keep their metrics visible.
export default function DeferredCommissionChart(props: Omit<EChartsReactProps, 'echarts'>) {
  return (
    <Suspense fallback={
      <Precarga variante="seccion" mensaje="Cargando gráfico" />
    }>
      <CommissionChart {...props} />
    </Suspense>
  );
}
