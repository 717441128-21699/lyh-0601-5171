import { useEffect, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { cn } from '@/lib/utils';
import type { DataPoint } from '../../../shared/index.js';

interface SpectrumChartProps {
  data: DataPoint[];
  title?: string;
  height?: number | string;
  className?: string;
  peakWavelength?: number;
  bandwidth?: number;
}

const DARK_THEME: echarts.EChartsOption = {
  backgroundColor: 'transparent',
  textStyle: {
    color: '#94A3B8',
  },
};

export default function SpectrumChart({
  data,
  title = '辐射频谱精细结构',
  height = 350,
  className,
  peakWavelength,
  bandwidth,
}: SpectrumChartProps) {
  const chartRef = useRef<ReactECharts>(null);

  useEffect(() => {
    const handleResize = () => {
      chartRef.current?.getEchartsInstance().resize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const markAreas: any[] = [];
  if (peakWavelength && bandwidth) {
    markAreas.push({
      silent: true,
      itemStyle: {
        color: 'rgba(14, 165, 233, 0.15)',
      },
      data: [
        { xAxis: peakWavelength - bandwidth / 2 },
        { xAxis: peakWavelength + bandwidth / 2 },
      ],
    });
  }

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
              波长: ${p.value[0].toFixed(4)} nm
            </div>
            <div style="color: #A855F7;">强度: ${p.value[1].toExponential(2)}</div>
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
      name: '波长 (nm)',
      nameTextStyle: {
        color: '#94A3B8',
      },
      axisLabel: {
        color: '#94A3B8',
        formatter: (value: number) => value.toFixed(2),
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
      name: '谱强度',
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
    series: [
      {
        name: '频谱',
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: data.map((d) => [d.x, d.y]),
        lineStyle: {
          width: 2,
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#8B5CF6' },
            { offset: 0.5, color: '#A855F7' },
            { offset: 1, color: '#D946EF' },
          ]),
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(168, 85, 247, 0.4)' },
            { offset: 1, color: 'rgba(168, 85, 247, 0.05)' },
          ]),
        },
        markArea: markAreas.length > 0 ? markAreas : undefined,
        markLine: peakWavelength
          ? {
              silent: true,
              symbol: 'none',
              lineStyle: {
                color: '#F59E0B',
                type: 'dashed',
              },
              data: [
                {
                  xAxis: peakWavelength,
                  label: {
                    color: '#F59E0B',
                    formatter: `峰值: ${peakWavelength.toFixed(3)} nm`,
                  },
                },
              ],
            }
          : undefined,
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
