import { useEffect, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { cn } from '@/lib/utils';
import type { DataPoint } from '../../../shared/index.js';

interface GainCurveChartProps {
  data: DataPoint[];
  title?: string;
  height?: number | string;
  className?: string;
  showLegend?: boolean;
}

const DARK_THEME: echarts.EChartsOption = {
  backgroundColor: 'transparent',
  textStyle: {
    color: '#94A3B8',
  },
  title: {
    textStyle: {
      color: '#F1F5F9',
    },
    subtextStyle: {
      color: '#94A3B8',
    },
  },
  legend: {
    textStyle: {
      color: '#94A3B8',
    },
  },
  tooltip: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
    textStyle: {
      color: '#F1F5F9',
    },
  },
  axisLine: {
    lineStyle: {
      color: '#334155',
    },
  },
  splitLine: {
    lineStyle: {
      color: '#334155',
      type: 'dashed' as const,
    },
  },
};

export default function GainCurveChart({
  data,
  title = '辐射功率增益曲线',
  height = 350,
  className,
  showLegend = true,
}: GainCurveChartProps) {
  const chartRef = useRef<ReactECharts>(null);

  useEffect(() => {
    const handleResize = () => {
      chartRef.current?.getEchartsInstance().resize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const xData = data.map((d) => d.x);
  const yData = data.map((d) => d.y);

  const option: echarts.EChartsOption = {
    ...DARK_THEME,
    title: {
      text: title,
      left: 'center',
      top: 10,
    },
    tooltip: {
      ...DARK_THEME.tooltip,
      trigger: 'axis',
      formatter: (params: any) => {
        const p = params[0];
        return `
          <div style="padding: 4px 8px;">
            <div style="font-weight: 600; margin-bottom: 4px; color: #F1F5F9;">z = ${p.value[0].toFixed(2)} m</div>
            <div style="color: #0EA5E9;">功率: ${p.value[1].toExponential(2)} W</div>
          </div>
        `;
      },
    },
    grid: {
      left: '12%',
      right: '8%',
      top: '18%',
      bottom: '15%',
    },
    xAxis: {
      type: 'category' as const,
      name: 'z (m)',
      nameTextStyle: {
        color: '#94A3B8',
      },
      axisLabel: {
        color: '#94A3B8',
        formatter: (value: number) => value.toFixed(0),
      },
      axisLine: DARK_THEME.axisLine,
      splitLine: DARK_THEME.splitLine,
      data: xData,
    } as echarts.XAXisOption,
    yAxis: {
      type: 'log',
      name: '功率 (W)',
      nameTextStyle: {
        color: '#94A3B8',
      },
      axisLabel: {
        color: '#94A3B8',
        formatter: (value: number) => value.toExponential(0),
      },
      axisLine: DARK_THEME.axisLine,
      splitLine: DARK_THEME.splitLine,
    },
    series: [
      {
        name: '辐射功率',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        data: data.map((d) => [d.x, d.y]),
        lineStyle: {
          width: 3,
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#0EA5E9' },
            { offset: 1, color: '#06B6D4' },
          ]),
        },
        itemStyle: {
          color: '#0EA5E9',
          borderColor: '#1E293B',
          borderWidth: 2,
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(14, 165, 233, 0.3)' },
            { offset: 1, color: 'rgba(14, 165, 233, 0.05)' },
          ]),
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: {
            color: '#F59E0B',
            type: 'dashed',
          },
          data: [
            {
              type: 'max',
              name: '峰值功率',
              label: {
                color: '#F59E0B',
                formatter: '峰值: {c}',
              },
            },
          ],
        },
      },
    ],
  };

  return (
    <div className={cn('w-full bg-[#1E293B] rounded-xl border border-[#334155] p-4', className)}>
      <ReactECharts
        ref={chartRef}
        option={option}
        style={{ height, width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  );
}
