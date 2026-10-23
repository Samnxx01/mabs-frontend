import ReactEChartsCore from 'echarts-for-react/lib/core';
import type { EChartsReactProps } from 'echarts-for-react';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { LabelLayout, UniversalTransition } from 'echarts/features';
import { CanvasRenderer } from 'echarts/renderers';

// The two commission KPI screens use these charts and the default canvas renderer.
echarts.use([
  BarChart, LineChart, PieChart, GridComponent, LegendComponent, TooltipComponent,
  LabelLayout, UniversalTransition, CanvasRenderer,
]);

export default function CommissionChart(props: Omit<EChartsReactProps, 'echarts'>) {
  return <ReactEChartsCore {...props} echarts={echarts} />;
}
