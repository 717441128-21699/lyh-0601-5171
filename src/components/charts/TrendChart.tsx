import { useEffect, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { cn } from '@/lib/utils';
import type { DailyStatistics } from '../../../shared/index.js';

interface TrendChartProps {
  data: DailyStatistics[];
  title?: string;
  height?: number | string;
  className?: string;
  metrics?: ('completionRate' | 'avgGainLength' | 'totalSimulations' | 'alertsCount')[];
}

const METRIC_CONFIG: Record<string, { name: string; color: string; unit: string }> = {
  completionRate: { name: '完成率', color: '#10B981', unit: '%' },
  avgGainLength: { name: '平均增益长度', color: '#0EA5E9', unit: 'm' },
  totalSimulations: { name: '模拟总数', color: '#8B5CF6', unit: '次' },
  alertsCount: { name: '预警数量', color: '#F59E0B', unit: '个' },
};

const DARK_THEME: echarts.EChartsOption = {
  backgroundColor: 'transparent',
  textStyle: {
    color: '#94A3B8',
  },
};

export default function TrendChart({
  data,
  title = '性能趋势图',
  height = 350,
  className,
  metrics = ['completionRate', 'avgGainLength'],
}: TrendChartProps) {
  const chartRef = useRef<ReactECharts>(null);

  useEffect(() => {
    const handleResize = () => {
      chartRef.current?.getEchartsInstance().resize();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const dates = data.map((d) => d.date);
  const series = metrics.map((metric) => {
    const config = METRIC_CONFIG[metric];
    return {
      name: config.name,
      type: 'line' as const,
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      yAxisIndex: metrics.indexOf(metric) > 0 ? 1 : 0,
      data: data.map((d) => {
        const value = d[metric];
        return metric === 'completionRate' ? (value * 100).toFixed(1) : value;
      }),
      lineStyle: {
        width: 3,
        color: config.color,
      },
      itemStyle: {
        color: config.color,
        borderColor: '#1E293B',
        borderWidth: 2,
      },
      areaStyle: metrics.indexOf(metric) === 0
        ? {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: `${config.color}40` },
              { offset: 1, color: `${config.color}05` },
            ]),
          }
        : undefined,
    };
  });

  const yAxes = metrics.map((metric, index) => {
    const config = METRIC_CONFIG[metric];
    return {
      type: 'value' as const,
      name: `${config.name} (${config.unit})`,
      position: (index % 2 === 0 ? 'left' : 'right') as 'left' | 'right',
      offset: index > 1 ? 60 : 0,
      nameTextStyle: {
        color: config.color,
      },
      axisLabel: {
        color: '#94A3B8',
        formatter: (value: number) => {
          return metric === 'completionRate' ? `${value}%` : value;
        },
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: config.color,
        },
      },
      splitLine: {
        lineStyle: {
          color: '#334155',
          type: 'dashed' as const,
        },
      },
    } as echarts.YAXisOption;
  });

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
      axisPointer: {
        type: 'cross',
        crossStyle: {
          color: '#334155',
        },
      },
    },
    legend: {
      data: metrics.map((m) => METRIC_CONFIG[m].name),
      top: 40,
      textStyle: {
        color: '#94A3B8',
      },
    },
    grid: {
      left: '12%',
      right: '15%',
      top: '25%',
      bottom: '12%',
    },
    xAxis: {
      type: 'category',
      data: dates,
      axisPointer: {
        type: 'shadow',
      },
      axisLabel: {
        color: '#94A3B8',
        rotate: 30,
        fontSize: 11,
      },
      axisLine: {
        lineStyle: {
          color: '#334155',
        },
      },
      splitLine: {
        show: false,
      },
    },
    yAxis: yAxes,
    series: series,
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
