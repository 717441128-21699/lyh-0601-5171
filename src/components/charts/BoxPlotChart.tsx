import { useEffect, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { cn } from '@/lib/utils';

interface BoxPlotData {
  name: string;
  values: [number, number, number, number, number];
}

interface BoxPlotChartProps {
  data: BoxPlotData[];
  title?: string;
  xAxisName?: string;
  yAxisName?: string;
  height?: number | string;
  className?: string;
}

const DARK_THEME: echarts.EChartsOption = {
  backgroundColor: 'transparent',
  textStyle: {
    color: '#94A3B8',
  },
};

export default function BoxPlotChart({
  data,
  title = '能谱对比分析',
  xAxisName = '模拟分组',
  yAxisName = '能谱值',
  height = 350,
  className,
}: BoxPlotChartProps) {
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
      trigger: 'item',
      backgroundColor: '#1E293B',
      borderColor: '#334155',
      textStyle: {
        color: '#F1F5F9',
      },
      formatter: (params: any) => {
        if (params.seriesType === 'boxplot') {
          const [min, q1, median, q3, max] = params.data;
          return `
            <div style="padding: 4px 8px;">
              <div style="font-weight: 600; margin-bottom: 8px; color: #F1F5F9;">${params.name}</div>
              <div style="color: #F59E0B;">最大值: ${max.toExponential(2)}</div>
              <div style="color: #10B981;">上四分位: ${q3.toExponential(2)}</div>
              <div style="color: #0EA5E9;">中位数: ${median.toExponential(2)}</div>
              <div style="color: #8B5CF6;">下四分位: ${q1.toExponential(2)}</div>
              <div style="color: #EF4444;">最小值: ${min.toExponential(2)}</div>
            </div>
          `;
        }
        return `
          <div style="padding: 4px 8px;">
            <div style="font-weight: 600; color: #F1F5F9;">异常值</div>
            <div style="color: #EF4444;">${params.data[1].toExponential(2)}</div>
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
      type: 'category',
      name: xAxisName,
      nameTextStyle: {
        color: '#94A3B8',
      },
      data: data.map((d) => d.name),
      axisLabel: {
        color: '#94A3B8',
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
    yAxis: {
      type: 'value',
      name: yAxisName,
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
        name: '能谱分布',
        type: 'boxplot',
        data: data.map((d) => d.values),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(14, 165, 233, 0.8)' },
            { offset: 1, color: 'rgba(14, 165, 233, 0.4)' },
          ]),
          borderColor: '#0EA5E9',
          borderWidth: 2,
        },
        emphasis: {
          itemStyle: {
            borderColor: '#06B6D4',
            shadowBlur: 10,
            shadowColor: 'rgba(14, 165, 233, 0.5)',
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
