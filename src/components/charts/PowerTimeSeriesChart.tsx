import { useEffect, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { cn } from '@/lib/utils';
import type { DataPoint } from '../../../shared/index.js';

interface PowerTimeSeriesChartProps {
  data: DataPoint[];
  title?: string;
  height?: number | string;
  className?: string;
  showArea?: boolean;
}

const DARK_THEME: echarts.EChartsOption = {
  backgroundColor: 'transparent',
  textStyle: {
    color: '#94A3B8',
  },
};

export default function PowerTimeSeriesChart({
  data,
  title = '功率时域波形',
  height = 350,
  className,
  showArea = true,
}: PowerTimeSeriesChartProps) {
  const chartRef = useRef<ReactECharts>(null);

  useEffect(() => {
    const handleResize = () => {
      chartRef.current?.getEchartsInstance().resize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const option: echarts.EChartsOption = {
    ...DARK_THEME,
    title: {
      text: title,
      left: 'center',
      top: 10,
      textStyle: {
        color: '#F1F5F9',
      },
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#1E293B',
      borderColor: '#334155',
      textStyle: {
        color: '#F1F5F9',
      },
      formatter: (params: any) => {
        const p = params[0];
        return `
          <div style="padding: 4px 8px;">
            <div style="font-weight: 600; margin-bottom: 4px; color: #F1F5F9;">
              t = ${p.value[0].toExponential(2)} s
            </div>
            <div style="color: #10B981;">功率: ${p.value[1].toExponential(2)} W</div>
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
      name: '时间 (s)',
      nameTextStyle: {
        color: '#94A3B8',
      },
      axisLabel: {
        color: '#94A3B8',
        formatter: (value: number) => value.toExponential(0),
      },
      axisLine: {
        lineStyle: {
          color: '#334155',
        },
      },
      splitLine: {
        show: false,
      },
      data: data.map((d) => d.x),
    } as echarts.XAXisOption,
    yAxis: {
      type: 'value',
      name: '功率 (W)',
      nameTextStyle: {
        color: '#94A3B8',
      },
      axisLabel: {
        color: '#94A3B8',
        formatter: (value: number) => value.toExponential(0),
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
    },
    dataZoom: [
      {
        type: 'inside',
        start: 0,
        end: 100,
      },
      {
        type: 'slider',
        height: 20,
        bottom: 10,
        borderColor: 'transparent',
        backgroundColor: '#334155',
        fillerColor: 'rgba(14, 165, 233, 0.2)',
        handleStyle: {
          color: '#0EA5E9',
        },
        textStyle: {
          color: '#94A3B8',
        },
        start: 0,
        end: 100,
      },
    ],
    series: [
      {
        name: '功率',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: data.map((d) => [d.x, d.y]),
        lineStyle: {
          width: 2.5,
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#10B981' },
            { offset: 0.5, color: '#0EA5E9' },
            { offset: 1, color: '#8B5CF6' },
          ]),
        },
        areaStyle: showArea
          ? {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(16, 185, 129, 0.4)' },
                { offset: 0.5, color: 'rgba(14, 165, 233, 0.2)' },
                { offset: 1, color: 'rgba(139, 92, 246, 0.05)' },
              ]),
            }
          : undefined,
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: {
            color: '#F59E0B',
            type: 'dashed',
          },
          data: [
            {
              type: 'average',
              name: '平均功率',
              label: {
                color: '#F59E0B',
                formatter: '平均: {c}',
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
