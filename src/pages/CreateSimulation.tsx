import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Zap,
  Activity,
  Settings,
  Sparkles,
  Info,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { PRIORITY_LABELS, type Priority } from '../../shared/index.js';
import { useSimulationStore } from '../store/index.js';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card.js';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';
import { Textarea } from '../components/ui/Textarea.js';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../components/ui/Select.js';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../components/ui/Tooltip.js';
import { Badge } from '../components/ui/Badge.js';
import { Switch } from '../components/ui/Switch.js';

const formSchema = z.object({
  name: z.string().min(1, '任务名称不能为空').max(100, '任务名称不能超过100个字符'),
  description: z.string().max(500, '描述不能超过500个字符').optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  electronBeamParams: z.object({
    energy: z.number().min(10, '能量不能小于10 MeV').max(10000, '能量不能大于10000 MeV'),
    energySpread: z.number().min(1e-6, '能量散度过小').max(0.1, '能量散度过大'),
    emittanceX: z.number().min(1e-9, '水平发射度过小').max(1e-3, '水平发射度过大'),
    emittanceY: z.number().min(1e-9, '垂直发射度过小').max(1e-3, '垂直发射度过大'),
    bunchLength: z.number().min(1e-8, '束团长度过小').max(1e-2, '束团长度过大'),
    peakCurrent: z.number().min(1, '峰值电流不能小于1 A').max(10000, '峰值电流不能大于10000 A'),
    charge: z.number().min(1e-12, '电荷量过小').max(1e-6, '电荷量过大'),
    compressionFactor: z.number().min(0.1, '压缩因子不能小于0.1').max(10, '压缩因子不能大于10').optional(),
  }),
  undulatorParams: z.object({
    periodLength: z.number().min(0.001, '周期长度过小').max(0.1, '周期长度过大'),
    peakField: z.number().min(0.1, '峰值磁场不能小于0.1 T').max(5, '峰值磁场不能大于5 T'),
    segments: z.number().int('分段数必须为整数').min(1, '分段数不能小于1').max(50, '分段数不能大于50'),
    segmentLength: z.number().min(0.5, '每段长度不能小于0.5 m').max(10, '每段长度不能大于10 m'),
    gap: z.number().min(0.001, '间隙过小').max(0.1, '间隙过大'),
    polarization: z.enum(['linear', 'circular', 'elliptical']).default('linear'),
  }),
  advancedParams: z.object({
    gridSizeX: z.number().int('网格大小必须为整数').min(8, '网格大小X不能小于8').max(128, '网格大小X不能大于128'),
    gridSizeY: z.number().int('网格大小必须为整数').min(8, '网格大小Y不能小于8').max(128, '网格大小Y不能大于128'),
    gridSizeZ: z.number().int('网格大小必须为整数').min(64, '网格大小Z不能小于64').max(1024, '网格大小Z不能大于1024'),
    timeSteps: z.number().int('时间步数必须为整数').min(100, '时间步数不能小于100').max(10000, '时间步数不能大于10000'),
    particleCount: z.number().int('粒子数必须为整数').min(1000, '粒子数不能小于1000').max(100000, '粒子数不能大于100000'),
    radiationWavelength: z.number().min(1e-10, '辐射波长过小').max(1e-6, '辐射波长过大'),
  }),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: '',
  description: '',
  priority: 'medium',
  electronBeamParams: {
    energy: 1000,
    energySpread: 0.001,
    emittanceX: 1e-6,
    emittanceY: 1e-6,
    bunchLength: 1e-5,
    peakCurrent: 1000,
    charge: 1e-9,
    compressionFactor: 1,
  },
  undulatorParams: {
    periodLength: 0.03,
    peakField: 1.0,
    segments: 10,
    segmentLength: 3.0,
    gap: 0.01,
    polarization: 'linear',
  },
  advancedParams: {
    gridSizeX: 32,
    gridSizeY: 32,
    gridSizeZ: 256,
    timeSteps: 1000,
    particleCount: 10000,
    radiationWavelength: 1e-9,
  },
};

const PRIORITY_COLORS: Record<Priority, string> = {
  low: 'bg-slate-500',
  medium: 'bg-amber-500',
  high: 'bg-red-500',
};

interface ParamInfo {
  label: string;
  unit: string;
  description: string;
  min?: number;
  max?: number;
  defaultValue?: number | string;
}

const ELECTRON_BEAM_PARAMS: Record<string, ParamInfo> = {
  energy: {
    label: '电子束能量',
    unit: 'MeV',
    description: '电子束的加速能量，决定了辐射的基波波长',
    defaultValue: 1000,
  },
  energySpread: {
    label: '能量散度',
    unit: '',
    description: '电子束中粒子能量的相对分布，影响增益和谱宽',
    defaultValue: 0.001,
  },
  emittanceX: {
    label: '水平发射度',
    unit: 'm·rad',
    description: '电子束在水平方向的相空间体积',
    defaultValue: 1e-6,
  },
  emittanceY: {
    label: '垂直发射度',
    unit: 'm·rad',
    description: '电子束在垂直方向的相空间体积',
    defaultValue: 1e-6,
  },
  bunchLength: {
    label: '束团长度',
    unit: 'm',
    description: '电子束团的纵向长度',
    defaultValue: 1e-5,
  },
  peakCurrent: {
    label: '峰值电流',
    unit: 'A',
    description: '束团的峰值电流，与增益长度成反比',
    defaultValue: 1000,
  },
  charge: {
    label: '电荷量',
    unit: 'C',
    description: '每个电子束团携带的总电荷量',
    defaultValue: 1e-9,
  },
  compressionFactor: {
    label: '压缩因子',
    unit: '',
    description: '电子束团的纵向压缩倍数',
    defaultValue: 1,
  },
};

const UNDULATOR_PARAMS: Record<string, ParamInfo> = {
  periodLength: {
    label: '波荡器周期长度',
    unit: 'm',
    description: '波荡器磁铁的周期长度',
    defaultValue: 0.03,
  },
  peakField: {
    label: '峰值磁场',
    unit: 'T',
    description: '波荡器间隙中心的峰值磁场强度',
    defaultValue: 1.0,
  },
  segments: {
    label: '分段数',
    unit: '段',
    description: '波荡器的分段总数',
    defaultValue: 10,
  },
  segmentLength: {
    label: '每段长度',
    unit: 'm',
    description: '每个波荡器段的长度',
    defaultValue: 3.0,
  },
  gap: {
    label: '磁间隙',
    unit: 'm',
    description: '上下磁铁阵列之间的距离',
    defaultValue: 0.01,
  },
  polarization: {
    label: '极化方式',
    unit: '',
    description: '辐射光的极化状态',
    defaultValue: 'linear',
  },
};

const ADVANCED_PARAMS: Record<string, ParamInfo> = {
  gridSizeX: {
    label: '网格大小 X',
    unit: '',
    description: '横向X方向的网格点数',
    defaultValue: 32,
  },
  gridSizeY: {
    label: '网格大小 Y',
    unit: '',
    description: '横向Y方向的网格点数',
    defaultValue: 32,
  },
  gridSizeZ: {
    label: '网格大小 Z',
    unit: '',
    description: '纵向Z方向的网格点数',
    defaultValue: 256,
  },
  timeSteps: {
    label: '时间步数',
    unit: '',
    description: '模拟的总时间步数',
    defaultValue: 1000,
  },
  particleCount: {
    label: '宏粒子数',
    unit: '',
    description: '用于模拟的宏粒子总数，粒子数越多精度越高但计算越慢',
    defaultValue: 10000,
  },
  radiationWavelength: {
    label: '辐射波长',
    unit: 'm',
    description: '目标辐射波长，用于数值网格设置',
    defaultValue: 1e-9,
  },
};

const POLARIZATION_OPTIONS = [
  { value: 'linear', label: '线偏振' },
  { value: 'circular', label: '圆偏振' },
  { value: 'elliptical', label: '椭圆偏振' },
];

export default function CreateSimulation() {
  const navigate = useNavigate();
  const { createSimulation, getRecommendations, recommendations, applyRecommendation, isLoading } = useSimulationStore();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isApplyingRecommendation, setIsApplyingRecommendation] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
    mode: 'onChange',
  });

  const watchedValues = watch();

  const handleApplyRecommendation = async () => {
    setIsApplyingRecommendation(true);
    try {
      await getRecommendations();
      if (recommendations.length > 0) {
        const bestRec = recommendations.reduce((prev, curr) =>
          curr.historicalSuccessRate > prev.historicalSuccessRate ? curr : prev
        );
        if (bestRec.parameters) {
          Object.entries(bestRec.parameters).forEach(([key, value]) => {
            if (key.startsWith('electronBeam.')) {
              const paramKey = key.replace('electronBeam.', '') as keyof FormValues['electronBeamParams'];
              if (paramKey in watchedValues.electronBeamParams) {
                setValue(`electronBeamParams.${paramKey}`, value, { shouldValidate: true });
              }
            } else if (key.startsWith('undulator.')) {
              const paramKey = key.replace('undulator.', '') as keyof FormValues['undulatorParams'];
              if (paramKey in watchedValues.undulatorParams) {
                setValue(`undulatorParams.${paramKey}`, value, { shouldValidate: true });
              }
            }
          });
        }
      }
    } catch (error) {
      console.error('获取推荐参数失败:', error);
    } finally {
      setIsApplyingRecommendation(false);
    }
  };

  const onSubmit = async (data: FormValues) => {
    try {
      const simulation = await createSimulation(data);
      navigate(`/simulations/${simulation.id}`);
    } catch (error) {
      console.error('创建模拟任务失败:', error);
    }
  };

  const handleReset = () => {
    reset(defaultValues);
  };

  const ParamField = ({
    name,
    info,
    path,
  }: {
    name: string;
    info: ParamInfo;
    path: `electronBeamParams.${keyof FormValues['electronBeamParams']}` | `undulatorParams.${keyof FormValues['undulatorParams']}` | `advancedParams.${keyof FormValues['advancedParams']}`;
  }) => {
    const error = errors[name as keyof typeof errors] ||
      (path.startsWith('electronBeamParams.') && errors.electronBeamParams?.[name as keyof FormValues['electronBeamParams']]) ||
      (path.startsWith('undulatorParams.') && errors.undulatorParams?.[name as keyof FormValues['undulatorParams']]) ||
      (path.startsWith('advancedParams.') && errors.advancedParams?.[name as keyof FormValues['advancedParams']]);

    return (
      <div>
        <div className="flex items-center gap-2 mb-2">
          <label className="text-sm text-slate-300 font-medium">{info.label}</label>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild={true}>
                <Info className="w-3.5 h-3.5 text-slate-500 cursor-help" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-sm">{info.description}</p>
                {info.defaultValue !== undefined && (
                  <p className="text-xs text-slate-400 mt-1">
                    默认值: {info.defaultValue} {info.unit}
                  </p>
                )}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {info.unit && (
            <Badge variant="outline" className="text-xs">
              {info.unit}
            </Badge>
          )}
        </div>
        <Controller
          name={path}
          control={control}
          render={({ field }) => (
            <Input
              type="number"
              step="any"
              placeholder={`输入${info.label}`}
              min={info.min}
              max={info.max}
              error={!!error}
              {...field}
              onChange={(e) => field.onChange(parseFloat(e.target.value))}
            />
          )}
        />
        {error && (
          <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            {error.message as string}
          </p>
        )}
      </div>
    );
  };

  const isValid = Object.keys(errors).length === 0;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />} asChild={true}>
            <Link to="/simulations">返回列表</Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">新建模拟任务</h1>
            <p className="text-slate-400 text-sm">配置自由电子激光物理模拟参数</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Sparkles className="w-4 h-4" />}
              onClick={handleApplyRecommendation}
              isLoading={isApplyingRecommendation}
            >
              智能推荐
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
            >
              重置
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="w-4 h-4 text-sky-500" />
                基本信息
              </CardTitle>
              <CardDescription>
                设置模拟任务的基本信息
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm text-slate-400 mb-2">任务名称 *</label>
                  <Controller
                    name="name"
                    control={control}
                    render={({ field }) => (
                      <Input
                        placeholder="输入模拟任务名称"
                        error={!!errors.name}
                        {...field}
                      />
                    )}
                  />
                  {errors.name && (
                    <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-2">优先级</label>
                  <Controller
                    name="priority"
                    control={control}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(PRIORITY_LABELS) as Priority[]).map((priority) => (
                            <SelectItem key={priority} value={priority}>
                              <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${PRIORITY_COLORS[priority]}`} />
                                {PRIORITY_LABELS[priority]}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-sm text-slate-400 mb-2">任务描述</label>
                  <Controller
                    name="description"
                    control={control}
                    render={({ field }) => (
                      <Textarea
                        placeholder="请输入模拟任务的描述信息..."
                        rows={3}
                        error={!!errors.description}
                        {...field}
                      />
                    )}
                  />
                  {errors.description && (
                    <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.description.message}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Zap className="w-4 h-4 text-sky-500" />
                电子束参数
              </CardTitle>
              <CardDescription>
                配置入射电子束的物理参数
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {Object.entries(ELECTRON_BEAM_PARAMS).map(([key, info]) => (
                  <ParamField
                    key={key}
                    name={key}
                    info={info}
                    path={`electronBeamParams.${key as keyof FormValues['electronBeamParams']}`}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="w-4 h-4 text-purple-500" />
                波荡器参数
              </CardTitle>
              <CardDescription>
                配置波荡器的物理结构参数
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.entries(UNDULATOR_PARAMS).map(([key, info]) => {
                  if (key === 'polarization') {
                    return (
                      <div key={key}>
                        <div className="flex items-center gap-2 mb-2">
                          <label className="text-sm text-slate-300 font-medium">{info.label}</label>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild={true}>
                                <Info className="w-3.5 h-3.5 text-slate-500 cursor-help" />
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs">
                                <p className="text-sm">{info.description}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                        <Controller
                          name="undulatorParams.polarization"
                          control={control}
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {POLARIZATION_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                    );
                  }
                  return (
                    <ParamField
                      key={key}
                      name={key}
                      info={info}
                      path={`undulatorParams.${key as keyof FormValues['undulatorParams']}`}
                    />
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Settings className="w-4 h-4 text-amber-500" />
                    高级参数
                  </CardTitle>
                  <CardDescription>
                    数值模拟的高级配置参数
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-400">显示高级参数</span>
                  <Switch checked={showAdvanced} onCheckedChange={setShowAdvanced} />
                </div>
              </div>
            </CardHeader>
            {showAdvanced && (
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Object.entries(ADVANCED_PARAMS).map(([key, info]) => (
                    <ParamField
                      key={key}
                      name={key}
                      info={info}
                      path={`advancedParams.${key as keyof FormValues['advancedParams']}`}
                    />
                  ))}
                </div>
              </CardContent>
            )}
          </Card>

          <div className="sticky bottom-6 z-10">
            <Card className="shadow-2xl shadow-sky-500/10">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {isValid ? (
                    <div className="flex items-center gap-2 text-green-400">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="text-sm">参数校验通过</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-amber-400">
                      <AlertCircle className="w-5 h-5" />
                      <span className="text-sm">请检查并修正参数错误</span>
                    </div>
                  )}
                  {isDirty && (
                    <Badge variant="outline" className="text-xs">
                      已修改
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="lg"
                    type="button"
                    onClick={() => navigate('/simulations')}
                  >
                    取消
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    type="submit"
                    isLoading={isLoading}
                    disabled={!isValid || isLoading}
                    leftIcon={!isLoading && <Plus className="w-4 h-4" />}
                  >
                    创建模拟任务
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </form>
      </div>
    </div>
  );
}
