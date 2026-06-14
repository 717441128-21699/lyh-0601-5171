import { useEffect, useRef, useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { cn } from '@/lib/utils';
import type { PhaseSpacePoint } from '../../../shared/index.js';

interface PhaseSpaceChartProps {
  data: PhaseSpacePoint[];
  title?: string;
  height?: number | string;
  className?: string;
}

const DARK_THEME: echarts.EChartsOption = {
  backgroundColor: 'transparent',
  textStyle: {
    color: '#94A3B8',
  },
};

export default function PhaseSpaceChart({
  data,
  title = '电子束纵向相空间演化',
  height = 350,
  className,
}: PhaseSpaceChartProps) {
  const chartRef = useRef<ReactECharts>(null);

  useEffect(() => {
    const handleResize = () => {
      chartRef.current?.getEchartsInstance().resize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const scatterData = useMemo(() => {
    return data.map((d) => [d.z, d.energy, d.weight]);
  }, [data]);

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
      trigger: 'item',
      backgroundColor: '#1E293B',
      borderColor: '#334155',
      textStyle: {
        color: '#F1F5F9',
      },
      formatter: (params: any) => {
        const p = params.data;
        return `
          <div style="padding: 4px 8px;">
            <div style="font-weight: 600; margin-bottom: 4px; color: #F1F5F9;">粒子信息</div>
            <div style="color: #10B981;">z: ${p[0].toFixed(4)} m</div>
            <div style="color: #0EA5E9;">能量: ${p[1].toFixed(4)} GeV</div>
            <div style="color: #F59E0B;">权重: ${p[2].toFixed(4)}</div>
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
      type: 'value',
      name: 'z (m)',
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
        lineStyle: {
          color: '#334155',
          type: 'dashed' as const,
        },
      },
    },
    yAxis: {
      type: 'value',
      name: '能量 (GeV)',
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
        lineStyle: {
          color: '#334155',
          type: 'dashed' as const,
        },
      },
    },
    visualMap: {
      type: 'continuous',
      min: Math.min(...data.map((d) => d.weight)),
      max: Math.max(...data.map((d) => d.weight)),
      dimension: 2,
      orient: 'vertical',
      right: '5%',
      top: 'center',
      text: ['高权重', '低权重'],
      textStyle: {
        color: '#94A3B8',
      },
      inRange: {
        color: ['#1E293B', '#0EA5E9', '#06B6D4', '#10B981', '#F59E0B'],
      },
      itemHeight: 150,
      itemWidth: 12,
    },
    series: [
      {
        name: '电子相空间',
        type: 'scatter',
        data: scatterData,
        symbolSize: (data: number[]) => {
          const weight = data[2];
          return 4 + weight * 8;
        },
        itemStyle: {
          opacity: 0.7,
        },
        emphasis: {
          itemStyle: {
            opacity: 1,
            shadowBlur: 10,
            shadowColor: '#0EA5E9',
          },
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
