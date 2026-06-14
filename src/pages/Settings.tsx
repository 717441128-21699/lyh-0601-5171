import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Settings as SettingsIcon,
  AlertTriangle,
  Server,
  Database,
  Wifi,
  Users,
  Save,
  RefreshCw,
  Play,
  CheckCircle2,
  XCircle,
  Monitor,
  Activity,
} from 'lucide-react';
import { ThresholdConfig } from '../../shared/index.js';
import { useSimulationStore, useAuthStore } from '../store';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/Tabs';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Switch } from '../components/ui/Switch';
import { Badge } from '../components/ui/Badge';
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';

const thresholdSchema = z.object({
  maxGainOscillation: z.number().min(0).max(100),
  maxEnergySpread: z.number().min(0).max(100),
  maxPowerDeviation: z.number().min(0).max(100),
  consecutiveSimulationsForDeviation: z.number().int().min(1).max(10),
  autoAdjustEnabled: z.boolean(),
});

type ThresholdFormData = z.infer<typeof thresholdSchema>;

interface SystemInfo {
  version: string;
  serverStatus: 'running' | 'stopped' | 'error';
  databaseStatus: 'connected' | 'disconnected' | 'error';
  websocketStatus: 'connected' | 'disconnected';
  onlineUsers: number;
}

const mockSystemInfo: SystemInfo = {
  version: 'v1.0.0',
  serverStatus: 'running',
  databaseStatus: 'connected',
  websocketStatus: 'connected',
  onlineUsers: 12,
};

export default function Settings() {
  const { user } = useAuthStore();
  const {
    thresholdConfig,
    suspendedConfigs,
    getThresholdConfig,
    updateThresholdConfig,
    getSuspendedConfigs,
    resumeConfig,
    isLoading,
    wsConnection,
  } = useSimulationStore();

  const [systemInfo, setSystemInfo] = useState<SystemInfo>(mockSystemInfo);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [selectedConfig, setSelectedConfig] = useState<string | null>(null);
  const [isResuming, setIsResuming] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<ThresholdFormData>({
    resolver: zodResolver(thresholdSchema),
    defaultValues: {
      maxGainOscillation: 10,
      maxEnergySpread: 5,
      maxPowerDeviation: 15,
      consecutiveSimulationsForDeviation: 3,
      autoAdjustEnabled: true,
    },
  });

  useEffect(() => {
    const fetchData = async () => {
      await Promise.all([getThresholdConfig(), getSuspendedConfigs()]);
    };
    fetchData();
  }, [getThresholdConfig, getSuspendedConfigs]);

  useEffect(() => {
    if (thresholdConfig) {
      reset({
        maxGainOscillation: thresholdConfig.maxGainOscillation,
        maxEnergySpread: thresholdConfig.maxEnergySpread,
        maxPowerDeviation: thresholdConfig.maxPowerDeviation,
        consecutiveSimulationsForDeviation: thresholdConfig.consecutiveSimulationsForDeviation,
        autoAdjustEnabled: thresholdConfig.autoAdjustEnabled,
      });
    }
  }, [thresholdConfig, reset]);

  useEffect(() => {
    const wsStatus = wsConnection?.readyState === WebSocket.OPEN ? 'connected' : 'disconnected';
    setSystemInfo((prev) => ({ ...prev, websocketStatus: wsStatus }));
  }, [wsConnection]);

  const onSubmit = async (data: ThresholdFormData) => {
    await updateThresholdConfig(data as Partial<ThresholdConfig>);
  };

  const handleResumeConfig = async () => {
    if (!selectedConfig) return;
    setIsResuming(true);
    try {
      await resumeConfig(selectedConfig);
      setResumeModalOpen(false);
      setSelectedConfig(null);
      await getSuspendedConfigs();
    } finally {
      setIsResuming(false);
    }
  };

  const openResumeModal = (configKey: string) => {
    setSelectedConfig(configKey);
    setResumeModalOpen(true);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN');
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: 'success' | 'destructive' | 'warning'; label: string }> = {
      running: { variant: 'success', label: '运行中' },
      stopped: { variant: 'destructive', label: '已停止' },
      error: { variant: 'destructive', label: '异常' },
      connected: { variant: 'success', label: '已连接' },
      disconnected: { variant: 'destructive', label: '未连接' },
    };
    const config = statusMap[status] || { variant: 'warning', label: '未知' };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const autoAdjustEnabled = watch('autoAdjustEnabled');

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            <SettingsIcon className="w-8 h-8 text-sky-500" />
            系统设置
          </h1>
          <p className="text-slate-400">配置系统参数、管理暂停配置和查看系统状态</p>
        </div>

        <Tabs defaultValue="threshold" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="threshold">阈值配置</TabsTrigger>
            <TabsTrigger value="suspended">暂停配置</TabsTrigger>
            <TabsTrigger value="system">系统信息</TabsTrigger>
          </TabsList>

          <TabsContent value="threshold">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-sky-500" />
                  阈值配置
                </CardTitle>
                <CardDescription>
                    配置模拟过程中的预警阈值和自动调整参数
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      最大增益震荡阈值 (%)
                    </label>
                    <Input
                      type="number"
                      step="0.1"
                      {...register('maxGainOscillation', { valueAsNumber: true })}
                      error={!!errors.maxGainOscillation}
                    />
                    {errors.maxGainOscillation && (
                      <p className="text-sm text-red-400">{errors.maxGainOscillation.message}</p>
                    )}
                    <p className="text-xs text-slate-500">
                      增益震荡超过此值时触发预警，默认10%
                    </p>
                  </div>

                    <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      最大能量散度阈值 (%)
                    </label>
                    <Input
                      type="number"
                      step="0.1"
                      {...register('maxEnergySpread', { valueAsNumber: true })}
                      error={!!errors.maxEnergySpread}
                    />
                    {errors.maxEnergySpread && (
                      <p className="text-sm text-red-400">{errors.maxEnergySpread.message}</p>
                    )}
                    <p className="text-xs text-slate-500">
                      能量散度超过此值时触发预警
                    </p>
                  </div>

                    <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      最大功率偏差阈值 (%)
                    </label>
                    <Input
                      type="number"
                      step="0.1"
                      {...register('maxPowerDeviation', { valueAsNumber: true })}
                      error={!!errors.maxPowerDeviation}
                    />
                    {errors.maxPowerDeviation && (
                      <p className="text-sm text-red-400">{errors.maxPowerDeviation.message}</p>
                    )}
                    <p className="text-xs text-slate-500">
                      功率偏差超过此值时触发预警，默认15%
                    </p>
                  </div>

                    <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-200">
                      连续模拟次数
                    </label>
                    <Input
                      type="number"
                      step="1"
                      {...register('consecutiveSimulationsForDeviation', { valueAsNumber: true })}
                      error={!!errors.consecutiveSimulationsForDeviation}
                    />
                    {errors.consecutiveSimulationsForDeviation && (
                      <p className="text-sm text-red-400">
                        {errors.consecutiveSimulationsForDeviation.message}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">
                      连续多少次模拟出现偏差时触发预警，默认3次
                    </p>
                  </div>
                </div>

                  <div className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-200">自动调整</p>
                      <p className="text-sm text-slate-400">
                        启用后系统将根据预警自动调整参数
                      </p>
                    </div>
                    <Switch
                      checked={autoAdjustEnabled}
                      {...register('autoAdjustEnabled')}
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => reset()}
                      disabled={!isDirty || isLoading}
                    >
                      <RefreshCw className="w-4 h-4" />
                      重置
                    </Button>
                    <Button
                      type="submit"
                      isLoading={isLoading}
                      disabled={!isDirty}
                    >
                      <Save className="w-4 h-4" />
                      保存配置
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="suspended">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-500" />
                      暂停配置
                    </CardTitle>
                    <CardDescription>
                      查看和恢复当前暂停的波荡器配置
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="w-4 h-4" />}
                    onClick={getSuspendedConfigs}
                    isLoading={isLoading}
                  >
                    刷新
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading && suspendedConfigs.length === 0 ? (
                  <div className="flex items-center justify-center py-12">
                    <Spinner size="md" />
                  </div>
                ) : suspendedConfigs.length > 0 ? (
                  <div className="space-y-4">
                    {suspendedConfigs.map((configKey) => (
                      <div
                        key={configKey}
                        className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg border border-slate-700 hover:border-amber-500/50 transition-colors"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                            <AlertTriangle className="w-5 h-5 text-amber-500" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-medium text-slate-100">配置键名</h3>
                              <Badge variant="outline" className="font-mono text-xs">
                                {configKey}
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-400">
                              该配置当前处于暂停状态，不会被用于模拟计算
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          leftIcon={<Play className="w-4 h-4" />}
                          onClick={() => openResumeModal(configKey)}
                        >
                          恢复配置
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-green-500" />
                    <p className="font-medium">当前没有暂停的配置</p>
                    <p className="text-sm mt-1">所有波荡器配置均处于正常运行状态</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Monitor className="w-5 h-5 text-sky-500" />
                  系统信息
                </CardTitle>
                <CardDescription>
                  查看系统运行状态和资源使用情况
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-700/30 rounded-lg border border-slate-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-sky-500/20 rounded-lg flex items-center justify-center">
                          <Monitor className="w-5 h-5 text-sky-500" />
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">系统版本</p>
                          <p className="font-medium text-slate-100">{systemInfo.version}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-700/30 rounded-lg border border-slate-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                          <Server className="w-5 h-5 text-green-500" />
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">服务器状态</p>
                          <p className="font-medium text-slate-100">
                            {getStatusBadge(systemInfo.serverStatus)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-700/30 rounded-lg border border-slate-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                          <Database className="w-5 h-5 text-emerald-500" />
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">数据库状态</p>
                          <p className="font-medium text-slate-100">
                            {getStatusBadge(systemInfo.databaseStatus)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-700/30 rounded-lg border border-slate-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                          <Wifi className="w-5 h-5 text-cyan-500" />
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">WebSocket连接</p>
                          <p className="font-medium text-slate-100">
                            {getStatusBadge(systemInfo.websocketStatus)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-700/30 rounded-lg border border-slate-700 md:col-span-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                          <Users className="w-5 h-5 text-purple-500" />
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">当前在线用户</p>
                          <p className="font-medium text-slate-100">
                            {systemInfo.onlineUsers} 人
                          </p>
                        </div>
                      </div>
                      <Badge variant="success">正常</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Modal open={resumeModalOpen} onOpenChange={setResumeModalOpen}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>恢复配置</ModalTitle>
            <ModalDescription>
              确定要恢复此波荡器配置吗？恢复后系统将重新启用该配置进行模拟计算。
            </ModalDescription>
          </ModalHeader>
          {selectedConfig && (
            <div className="p-4 bg-slate-700/30 rounded-lg">
              <p className="text-sm text-slate-400 mb-1">配置键名</p>
              <p className="font-mono text-slate-200">{selectedConfig}</p>
            </div>
          )}
          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => setResumeModalOpen(false)}
              disabled={isResuming}
            >
              <XCircle className="w-4 h-4" />
              取消
            </Button>
            <Button
              variant="primary"
              onClick={handleResumeConfig}
              isLoading={isResuming}
              leftIcon={<Play className="w-4 h-4" />}
            >
              确认恢复
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
