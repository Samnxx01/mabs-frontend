import { lazy, Suspense } from 'react';
import type { EChartsReactProps } from 'echarts-for-react';

const CommissionChart = lazy(() => import('./CommissionChart'));

// Mounted only by KPI screens that already have chart data; keep their metrics visible.
export default function DeferredCommissionChart(props: Omit<EChartsReactProps, 'echarts'>) {
  return (
    <Suspense fallback={
      <div role="status" className="flex items-center justify-center text-xs text-muted-foreground" style={props.style}>
        Cargando gráfico...
      </div>
    }>
      <CommissionChart {...props} />
    </Suspense>
  );
}
