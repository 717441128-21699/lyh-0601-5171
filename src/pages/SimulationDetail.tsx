import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  RefreshCw,
  Download,
  FileDown,
  Settings,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Zap,
  Gauge,
  Activity,
  BarChart3,
  Signal,
  Timer,
  Users,
  Check,
  Edit3,
} from 'lucide-react';
import {
  SIMULATION_STATUS_LABELS,
  PRIORITY_LABELS,
  ALERT_SEVERITY_LABELS,
  ALERT_TYPE_LABELS,
  USER_ROLE_LABELS,
  type UserRole,
  type Alert,
  type AdjustmentLog,
  type Approval,
} from '../../shared/index.js';
import { useSimulationStore } from '../store/index.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card.js';
import { Button } from '../components/ui/Button.js';
import { Progress } from '../components/ui/Progress.js';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '../components/ui/Tabs.js';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalFooter,
  ModalClose,
} from '../components/ui/Modal.js';
import { Input } from '../components/ui/Input.js';
import { Textarea } from '../components/ui/Textarea.js';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../components/ui/Select.js';
import { Badge } from '../components/ui/Badge.js';
import StatusBadge from '../components/charts/StatusBadge.js';
import GainCurveChart from '../components/charts/GainCurveChart.js';
import SpectrumChart from '../components/charts/SpectrumChart.js';
import PhaseSpaceChart from '../components/charts/PhaseSpaceChart.js';
import PowerTimeSeriesChart from '../components/charts/PowerTimeSeriesChart.js';
import AlertItem from '../components/charts/AlertItem.js';
import { Spinner } from '../components/ui/Spinner.js';
import Empty from '../components/Empty.js';

const PRIORITY_COLORS: Record<string, string> = {
  low: 'bg-slate-500',
  medium: 'bg-amber-500',
  high: 'bg-red-500',
};

const PARAMETER_OPTIONS = [
  { value: 'segments', label: '波荡器分段数', unit: '段', min: 1, max: 50 },
  { value: 'compressionFactor', label: '电子束压缩因子', unit: '', min: 0.1, max: 10 },
];

export default function SimulationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const {
    currentSimulation,
    currentResult,
    currentAlerts,
    currentAdjustmentLogs,
    currentApprovals,
    streamData,
    isLoading,
    getSimulation,
    retrySimulation,
    adjustAndRestart,
    approveBeamQuality,
    approveRadiationPerformance,
    reviewAlert,
    exportData,
    downloadReport,
    connectWebSocket,
    disconnectWebSocket,
    getAlerts,
  } = useSimulationStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState<'beam' | 'radiation' | null>(null);
  const [adjustParam, setAdjustParam] = useState('segments');
  const [adjustValue, setAdjustValue] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [approveComment, setApproveComment] = useState('');
  const [exportFormat, setExportFormat] = useState<'csv' | 'json' | 'field' | 'particle'>('json');
  const [showExportModal, setShowExportModal] = useState(false);

  useEffect(() => {
    if (id) {
      getSimulation(id);
      connectWebSocket(id);
    }
    return () => {
      disconnectWebSocket();
    };
  }, [id, getSimulation, connectWebSocket, disconnectWebSocket]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatValue = (value: number, unit?: string, decimals?: number) => {
    if (value === undefined || value === null) return '-';
    const formatted = decimals !== undefined ? value.toFixed(decimals) : value.toString();
    return unit ? `${formatted} ${unit}` : formatted;
  };

  const handleRetry = async () => {
    if (!id) return;
    try {
      await retrySimulation(id);
    } catch (error) {
      console.error('重试失败:', error);
    }
  };

  const handleAdjustSubmit = async () => {
    if (!id || !adjustValue || !adjustReason) return;
    try {
      await adjustAndRestart(id, adjustParam, parseFloat(adjustValue), adjustReason);
      setShowAdjustModal(false);
      setAdjustValue('');
      setAdjustReason('');
    } catch (error) {
      console.error('调整失败:', error);
    }
  };

  const handleApprove = async (approved: boolean) => {
    if (!id || !showApproveModal) return;
    try {
      if (showApproveModal === 'beam') {
        await approveBeamQuality(id, approved, approveComment);
      } else {
        await approveRadiationPerformance(id, approved, approveComment);
      }
      setShowApproveModal(null);
      setApproveComment('');
      if (id) {
        getSimulation(id);
      }
    } catch (error) {
      console.error('审批失败:', error);
    }
  };

  const handleViewAlert = async (alert: Alert) => {
    try {
      await reviewAlert(alert.id, 'reviewed');
    } catch (error) {
      console.error('查看失败:', error);
    }
  };

  const handleResolveAlert = async (alert: Alert) => {
    try {
      await reviewAlert(alert.id, 'resolved');
    } catch (error) {
      console.error('解决失败:', error);
    }
  };

  const handleExport = async () => {
    if (!id) return;
    try {
      await exportData(id, exportFormat);
      setShowExportModal(false);
    } catch (error) {
      console.error('导出失败:', error);
    }
  };

  const handleDownloadReport = async () => {
    if (!id) return;
    try {
      await downloadReport(id);
    } catch (error) {
      console.error('下载报告失败:', error);
    }
  };

  const canApproveBeam = user?.role === 'accelerator_physicist' || user?.role === 'chief_scientist' || user?.role === 'admin';
  const canApproveRadiation = user?.role === 'fel_physicist' || user?.role === 'chief_scientist' || user?.role === 'admin';
  const needsBeamApproval = currentSimulation?.status === 'awaiting_beam_approval';
  const needsRadiationApproval = currentSimulation?.status === 'awaiting_radiation_approval';

  const paramConfig = PARAMETER_OPTIONS.find((p) => p.value === adjustParam);
  const currentValue = currentSimulation
    ? adjustParam === 'segments'
      ? currentSimulation.undulatorParams.segments
      : currentSimulation.electronBeamParams.compressionFactor || 1
    : 0;

  if (isLoading && !currentSimulation) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Spinner className="w-12 h-12" />
        <span className="ml-3 text-slate-400 text-lg">加载中...</span>
      </div>
    );
  }

  if (!currentSimulation) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Empty
          title="模拟任务不存在"
          description="请检查任务ID是否正确"
          action={
            <Button variant="primary" asChild={true}>
              <Link to="/simulations">返回列表</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const displayResult = streamData && currentResult
    ? {
        ...currentResult,
        powerTimeSeries: currentResult.powerTimeSeries.map((dp, idx) =>
          idx === currentResult.powerTimeSeries.length - 1 && streamData.power
            ? { ...dp, y: streamData.power }
            : dp
        ),
      }
    : currentResult;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1600px] mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />} asChild={true}>
            <Link to="/simulations">返回列表</Link>
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{currentSimulation.name}</h1>
            {currentSimulation.description && (
              <p className="text-slate-400 text-sm mt-1">{currentSimulation.description}</p>
            )}
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-3">
                <div>
                  <span className="text-sm text-slate-400">状态</span>
                  <div className="mt-1">
                    <StatusBadge status={currentSimulation.status} size="lg" />
                  </div>
                </div>
                <div>
                  <span className="text-sm text-slate-400">优先级</span>
                  <div className="mt-1 flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${PRIORITY_COLORS[currentSimulation.priority]}`} />
                    <span className="text-slate-200">{PRIORITY_LABELS[currentSimulation.priority]}</span>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <span className="text-sm text-slate-400">创建时间</span>
                  <p className="text-slate-200 mt-1">{formatDate(currentSimulation.createdAt)}</p>
                </div>
                <div>
                  <span className="text-sm text-slate-400">创建者</span>
                  <p className="text-slate-200 mt-1">{currentSimulation.createdBy}</p>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <span className="text-sm text-slate-400">进度</span>
                  <div className="mt-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-slate-400">
                        {streamData?.currentStep || currentSimulation.currentStep || ''}
                      </span>
                      <span className="text-sm font-medium text-sky-400">
                        {streamData?.progress ?? currentSimulation.progress}%
                      </span>
                    </div>
                    <Progress value={streamData?.progress ?? currentSimulation.progress} />
                  </div>
                </div>
                {streamData && (
                  <div className="flex items-center gap-2 text-xs text-green-400">
                    <Activity className="w-3 h-3 animate-pulse" />
                    <span>实时数据更新中</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col justify-end gap-2">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="w-4 h-4" />}
                    onClick={handleRetry}
                  >
                    重试
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Settings className="w-4 h-4" />}
                    onClick={() => setShowAdjustModal(true)}
                  >
                    调整参数
                  </Button>
                </div>
                <div className="flex gap-2">
                  {needsBeamApproval && canApproveBeam && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<CheckCircle className="w-4 h-4" />}
                      onClick={() => setShowApproveModal('beam')}
                    >
                      束流审批
                    </Button>
                  )}
                  {needsRadiationApproval && canApproveRadiation && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<CheckCircle className="w-4 h-4" />}
                      onClick={() => setShowApproveModal('radiation')}
                    >
                      辐射审批
                    </Button>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Download className="w-4 h-4" />}
                    onClick={handleDownloadReport}
                    disabled={!currentResult}
                  >
                    下载报告
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<FileDown className="w-4 h-4" />}
                    onClick={() => setShowExportModal(true)}
                    disabled={!currentResult}
                  >
                    导出数据
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="border-b border-slate-700 px-6 pt-4">
                <TabsList className="bg-transparent p-0 h-auto gap-1">
                  <TabsTrigger value="overview" className="data-[state=active]:bg-slate-800 rounded-t-lg rounded-b-none">
                    <BarChart3 className="w-4 h-4 mr-2" />
                    概览
                  </TabsTrigger>
                  <TabsTrigger value="gain" className="data-[state=active]:bg-slate-800 rounded-t-lg rounded-b-none">
                    <Activity className="w-4 h-4 mr-2" />
                    增益曲线
                  </TabsTrigger>
                  <TabsTrigger value="spectrum" className="data-[state=active]:bg-slate-800 rounded-t-lg rounded-b-none">
                    <Signal className="w-4 h-4 mr-2" />
                    频谱分析
                  </TabsTrigger>
                  <TabsTrigger value="phasespace" className="data-[state=active]:bg-slate-800 rounded-t-lg rounded-b-none">
                    <Gauge className="w-4 h-4 mr-2" />
                    相空间
                  </TabsTrigger>
                  <TabsTrigger value="power" className="data-[state=active]:bg-slate-800 rounded-t-lg rounded-b-none">
                    <Zap className="w-4 h-4 mr-2" />
                    功率时域
                  </TabsTrigger>
                  <TabsTrigger value="alerts" className="data-[state=active]:bg-slate-800 rounded-t-lg rounded-b-none">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    预警信息
                    {currentAlerts.length > 0 && (
                      <Badge variant="destructive" className="ml-2 text-xs">
                        {currentAlerts.filter((a) => a.status === 'pending').length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="adjustments" className="data-[state=active]:bg-slate-800 rounded-t-lg rounded-b-none">
                    <Edit3 className="w-4 h-4 mr-2" />
                    调整日志
                  </TabsTrigger>
                  <TabsTrigger value="approvals" className="data-[state=active]:bg-slate-800 rounded-t-lg rounded-b-none">
                    <Users className="w-4 h-4 mr-2" />
                    审批记录
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="p-6">
                <TabsContent value="overview">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Zap className="w-4 h-4 text-sky-500" />
                          电子束参数
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-sm text-slate-400">能量</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.electronBeamParams.energy, 'MeV')}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">能量散度</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.electronBeamParams.energySpread, '', 6)}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">水平发射度</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.electronBeamParams.emittanceX, 'm·rad', 8)}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">垂直发射度</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.electronBeamParams.emittanceY, 'm·rad', 8)}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">束团长度</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.electronBeamParams.bunchLength, 'm', 6)}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">峰值电流</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.electronBeamParams.peakCurrent, 'A')}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">电荷量</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.electronBeamParams.charge, 'C', 10)}
                            </p>
                          </div>
                          {currentSimulation.electronBeamParams.compressionFactor && (
                            <div>
                              <span className="text-sm text-slate-400">压缩因子</span>
                              <p className="text-slate-100 font-medium">
                                {formatValue(currentSimulation.electronBeamParams.compressionFactor, '', 2)}
                              </p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Activity className="w-4 h-4 text-purple-500" />
                          波荡器参数
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-sm text-slate-400">周期长度</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.undulatorParams.periodLength, 'm', 4)}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">峰值磁场</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.undulatorParams.peakField, 'T', 2)}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">分段数</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.undulatorParams.segments, '段')}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">每段长度</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.undulatorParams.segmentLength, 'm', 2)}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">间隙</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.undulatorParams.gap, 'm', 4)}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">极化方式</span>
                            <p className="text-slate-100 font-medium">
                              {currentSimulation.undulatorParams.polarization === 'linear'
                                ? '线偏振'
                                : currentSimulation.undulatorParams.polarization === 'circular'
                                ? '圆偏振'
                                : '椭圆偏振'}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <Settings className="w-4 h-4 text-amber-500" />
                          高级参数
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-sm text-slate-400">网格大小 X</span>
                            <p className="text-slate-100 font-medium">
                              {currentSimulation.advancedParams.gridSizeX}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">网格大小 Y</span>
                            <p className="text-slate-100 font-medium">
                              {currentSimulation.advancedParams.gridSizeY}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">网格大小 Z</span>
                            <p className="text-slate-100 font-medium">
                              {currentSimulation.advancedParams.gridSizeZ}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">时间步数</span>
                            <p className="text-slate-100 font-medium">
                              {currentSimulation.advancedParams.timeSteps}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">粒子数</span>
                            <p className="text-slate-100 font-medium">
                              {currentSimulation.advancedParams.particleCount.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <span className="text-sm text-slate-400">辐射波长</span>
                            <p className="text-slate-100 font-medium">
                              {formatValue(currentSimulation.advancedParams.radiationWavelength, 'm', 10)}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-green-500" />
                          结果指标
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {displayResult ? (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-sm text-slate-400">饱和功率</span>
                              <p className="text-slate-100 font-medium">
                                {formatValue(displayResult.saturationPower, 'W', 2)}
                              </p>
                            </div>
                            <div>
                              <span className="text-sm text-slate-400">饱和长度</span>
                              <p className="text-slate-100 font-medium">
                                {formatValue(displayResult.saturationLength, 'm', 2)}
                              </p>
                            </div>
                            <div>
                              <span className="text-sm text-slate-400">增益长度</span>
                              <p className="text-slate-100 font-medium">
                                {formatValue(displayResult.gainLength, 'm', 3)}
                              </p>
                            </div>
                            <div>
                              <span className="text-sm text-slate-400">峰值波长</span>
                              <p className="text-slate-100 font-medium">
                                {formatValue(displayResult.peakWavelength * 1e9, 'nm', 3)}
                              </p>
                            </div>
                            <div>
                              <span className="text-sm text-slate-400">带宽</span>
                              <p className="text-slate-100 font-medium">
                                {formatValue(displayResult.bandwidth * 1e9, 'nm', 4)}
                              </p>
                            </div>
                            <div>
                              <span className="text-sm text-slate-400">效率</span>
                              <p className="text-slate-100 font-medium">
                                {(displayResult.efficiency * 100).toFixed(2)}%
                              </p>
                            </div>
                            <div>
                              <span className="text-sm text-slate-400">亮度</span>
                              <p className="text-slate-100 font-medium">
                                {formatValue(displayResult.brightness, 'photons/s/mm²/mrad²/0.1%BW', 2)}
                              </p>
                            </div>
                            <div>
                              <span className="text-sm text-slate-400">脉冲持续时间</span>
                              <p className="text-slate-100 font-medium">
                                {formatValue(displayResult.pulseDuration * 1e15, 'fs', 2)}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-8 text-slate-500">
                            <Timer className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p>模拟结果暂无</p>
                            <p className="text-sm mt-1">请等待模拟完成</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="gain">
                  {displayResult && displayResult.powerTimeSeries.length > 0 ? (
                    <GainCurveChart data={displayResult.powerTimeSeries} height={450} />
                  ) : (
                    <div className="text-center py-16 text-slate-500">
                      <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>增益曲线数据暂无</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="spectrum">
                  {displayResult && displayResult.spectrumData.length > 0 ? (
                    <SpectrumChart
                      data={displayResult.spectrumData.map((d) => ({ ...d, x: d.x * 1e9 }))}
                      height={450}
                      peakWavelength={displayResult.peakWavelength * 1e9}
                      bandwidth={displayResult.bandwidth * 1e9}
                    />
                  ) : (
                    <div className="text-center py-16 text-slate-500">
                      <Signal className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>频谱分析数据暂无</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="phasespace">
                  {displayResult && displayResult.phaseSpaceData.length > 0 ? (
                    <PhaseSpaceChart
                      data={displayResult.phaseSpaceData}
                      height={450}
                    />
                  ) : (
                    <div className="text-center py-16 text-slate-500">
                      <Gauge className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>相空间数据暂无</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="power">
                  {displayResult && displayResult.powerTimeSeries.length > 0 ? (
                    <PowerTimeSeriesChart data={displayResult.powerTimeSeries} height={450} />
                  ) : (
                    <div className="text-center py-16 text-slate-500">
                      <Zap className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>功率时域数据暂无</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="alerts">
                  {currentAlerts.length > 0 ? (
                    <div className="space-y-4">
                      {currentAlerts.map((alert) => (
                        <AlertItem
                          key={alert.id}
                          alert={alert}
                          onView={handleViewAlert}
                          onResolve={handleResolveAlert}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16 text-slate-500">
                      <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500 opacity-50" />
                      <p>暂无预警信息</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="adjustments">
                  {currentAdjustmentLogs.length > 0 ? (
                    <div className="space-y-4">
                      {currentAdjustmentLogs.map((log) => (
                        <Card key={log.id}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <span className="font-medium text-slate-100">
                                    {log.parameterName === 'segments' ? '波荡器分段数' : log.parameterName}
                                  </span>
                                  <Badge
                                    variant={log.reviewStatus === 'approved' ? 'default' : log.reviewStatus === 'rejected' ? 'destructive' : 'outline'}
                                  >
                                    {log.reviewStatus === 'approved' ? '已批准' : log.reviewStatus === 'rejected' ? '已拒绝' : '待审核'}
                                  </Badge>
                                </div>
                                <div className="text-sm text-slate-400 mb-2">
                                  <span className="text-slate-300">{log.oldValue}</span>
                                  <span className="mx-2">→</span>
                                  <span className="text-sky-400 font-medium">{log.newValue}</span>
                                </div>
                                <p className="text-sm text-slate-400">{log.reason}</p>
                                <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Users className="w-3 h-3" />
                                    {log.adjustedBy}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {formatDate(log.timestamp)}
                                  </span>
                                  {log.reviewedBy && (
                                    <span className="flex items-center gap-1">
                                      <Check className="w-3 h-3" />
                                      由 {log.reviewedBy} 审核
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16 text-slate-500">
                      <Edit3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>暂无参数调整记录</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="approvals">
                  {currentApprovals.length > 0 ? (
                    <div className="space-y-4">
                      {currentApprovals.map((approval) => (
                        <Card key={approval.id}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3">
                                <div
                                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                    approval.status === 'approved' ? 'bg-green-500/20' : 'bg-red-500/20'
                                  }`}
                                >
                                  {approval.status === 'approved' ? (
                                    <CheckCircle className="w-5 h-5 text-green-500" />
                                  ) : (
                                    <XCircle className="w-5 h-5 text-red-500" />
                                  )}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium text-slate-100">
                                      {approval.type === 'beam_quality' ? '束流质量审批' : '辐射性能审批'}
                                    </span>
                                    <Badge
                                      variant={approval.status === 'approved' ? 'default' : 'destructive'}
                                    >
                                      {approval.status === 'approved' ? '通过' : '拒绝'}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-slate-400 mb-1">
                                    审批人：{approval.approverName}
                                  </p>
                                  {approval.comments && (
                                    <p className="text-sm text-slate-300 bg-slate-800 p-2 rounded">
                                      {approval.comments}
                                    </p>
                                  )}
                                  <p className="text-xs text-slate-500 mt-2">
                                    {formatDate(approval.createdAt)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16 text-slate-500">
                      <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>暂无审批记录</p>
                    </div>
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <Modal open={showAdjustModal} onOpenChange={setShowAdjustModal}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>调整参数并重试</ModalTitle>
            <ModalDescription>
              调整模拟参数并重新启动任务。请谨慎操作，这将重置当前模拟进度。
            </ModalDescription>
          </ModalHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-2">选择参数</label>
              <Select value={adjustParam} onValueChange={setAdjustParam}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PARAMETER_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-2">
                当前值：{currentValue} {paramConfig?.unit}
              </label>
              <Input
                type="number"
                min={paramConfig?.min}
                max={paramConfig?.max}
                step="0.1"
                placeholder={`输入新值 (范围: ${paramConfig?.min} - ${paramConfig?.max})`}
                value={adjustValue}
                onChange={(e) => setAdjustValue(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-2">调整原因</label>
              <Textarea
                placeholder="请说明调整参数的原因..."
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <ModalFooter>
            <ModalClose asChild={true}>
              <Button variant="outline">取消</Button>
            </ModalClose>
            <Button
              variant="primary"
              onClick={handleAdjustSubmit}
              disabled={!adjustValue || !adjustReason}
            >
              确认调整并重试
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal
        open={showApproveModal !== null}
        onOpenChange={(open) => !open && setShowApproveModal(null)}
      >
        <ModalContent>
          <ModalHeader>
            <ModalTitle>
              {showApproveModal === 'beam' ? '束流质量审批' : '辐射性能审批'}
            </ModalTitle>
            <ModalDescription>
              {showApproveModal === 'beam'
                ? '请审核电子束质量参数是否符合实验要求。'
                : '请审核辐射性能结果是否符合预期指标。'}
            </ModalDescription>
          </ModalHeader>
          <div>
            <label className="block text-sm text-slate-400 mb-2">审批意见（可选）</label>
            <Textarea
              placeholder="请输入审批意见..."
              value={approveComment}
              onChange={(e) => setApproveComment(e.target.value)}
              rows={3}
            />
          </div>
          <ModalFooter>
            <ModalClose asChild={true}>
              <Button variant="outline">取消</Button>
            </ModalClose>
            <Button variant="destructive" onClick={() => handleApprove(false)} leftIcon={<XCircle className="w-4 h-4" />}>
              拒绝
            </Button>
            <Button variant="primary" onClick={() => handleApprove(true)} leftIcon={<CheckCircle className="w-4 h-4" />}>
              通过
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal open={showExportModal} onOpenChange={setShowExportModal}>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>导出数据</ModalTitle>
            <ModalDescription>
              选择导出格式，将模拟结果数据下载到本地。
            </ModalDescription>
          </ModalHeader>
          <div>
            <label className="block text-sm text-slate-400 mb-2">导出格式</label>
            <Select value={exportFormat} onValueChange={(v) => setExportFormat(v as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="json">JSON 格式</SelectItem>
                <SelectItem value="csv">CSV 格式</SelectItem>
                <SelectItem value="field">场数据</SelectItem>
                <SelectItem value="particle">粒子数据</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <ModalFooter>
            <ModalClose asChild={true}>
              <Button variant="outline">取消</Button>
            </ModalClose>
            <Button variant="primary" onClick={handleExport} leftIcon={<Download className="w-4 h-4" />}>
              导出
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
