import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Clock,
  Filter,
  RefreshCw,
  Eye,
  CheckSquare,
  Square,
  Bell,
  Activity,
  AlertOctagon,
  AlertCircle,
  Settings,
  ExternalLink,
} from 'lucide-react';
import {
  ALERT_TYPE_LABELS,
  ALERT_SEVERITY_LABELS,
  SIMULATION_STATUS_LABELS,
  SIMULATION_STATUS_COLORS,
  type Alert,
  type AlertType,
  type AlertSeverity,
  type AlertStatus,
} from '../../shared/index.js';
import { useSimulationStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../components/ui/Select';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalFooter,
} from '../components/ui/Modal';
import { Textarea } from '../components/ui/Textarea';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import { Input } from '../components/ui/Input';
import {
  Toast,
  ToastTitle,
  ToastDescription,
} from '../components/ui/Toast';

const ALERT_STATUS_LABELS: Record<AlertStatus, string> = {
  pending: '待处理',
  reviewed: '已复核',
  resolved: '已解决',
};

const ALERT_STATUS_COLORS: Record<AlertStatus, string> = {
  pending: 'bg-orange-500',
  reviewed: 'bg-blue-500',
  resolved: 'bg-green-500',
};

const PARAMETER_OPTIONS = [
  { value: 'segments', label: '波荡器分段数', unit: '段', min: 1, max: 50 },
  { value: 'compressionFactor', label: '电子束压缩因子', unit: '', min: 0.1, max: 10 },
];

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg: string;
}

function StatCard({ label, value, icon: Icon, color, bg }: StatCardProps) {
  return (
    <Card className="hover:border-sky-500/50 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400 mb-1">{label}</p>
            <p className="text-2xl font-bold text-slate-100">{value}</p>
          </div>
          <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center`}>
            <Icon className={`w-6 h-6 ${color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface ReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  alert: Alert | null;
  onReview: (status: 'reviewed' | 'resolved', comment: string) => void;
  onAdjust: (parameterName: string, newValue: number, reason: string) => void;
  isLoading: boolean;
}

function ReviewDialog({
  open,
  onOpenChange,
  alert,
  onReview,
  onAdjust,
  isLoading,
}: ReviewDialogProps) {
  const navigate = useNavigate();
  const [comment, setComment] = useState('');
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [adjustParam, setAdjustParam] = useState('segments');
  const [adjustValue, setAdjustValue] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    if (open) {
      setComment('');
      setShowAdjustDialog(false);
      setAdjustParam('segments');
      setAdjustValue('');
      setAdjustReason('');
    }
  }, [open]);

  if (!alert) return null;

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

  const getCurrentValue = () => {
    if (alert.type === 'gain_oscillation') {
      return alert.data.gainOscillation;
    }
    if (alert.type === 'energy_spread') {
      return alert.data.energySpread;
    }
    return undefined;
  };

  const currentValue = getCurrentValue();
  const threshold = alert.data.threshold;
  const valueUnit = alert.type === 'gain_oscillation' ? '%' : '';
  const paramConfig = PARAMETER_OPTIONS.find((p) => p.value === adjustParam);

  const handleAdjustSubmit = () => {
    if (!adjustValue || !adjustReason) return;
    const numValue = parseFloat(adjustValue);
    if (isNaN(numValue)) return;
    if (paramConfig && (numValue < paramConfig.min || numValue > paramConfig.max)) return;
    onAdjust(adjustParam, numValue, adjustReason);
    setShowAdjustDialog(false);
    onOpenChange(false);
  };

  return (
    <>
      <Modal open={open && !showAdjustDialog} onOpenChange={onOpenChange}>
        <ModalContent className="max-w-2xl">
          <ModalHeader>
            <ModalTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-sky-500" />
              预警详情
            </ModalTitle>
            <ModalDescription>
              预警ID：{alert.id}
            </ModalDescription>
          </ModalHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 p-4 bg-slate-700/30 rounded-lg">
              <div>
                <p className="text-sm text-slate-400 mb-1">预警类型</p>
                <p className="text-sm text-slate-200">{ALERT_TYPE_LABELS[alert.type]}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400 mb-1">严重级别</p>
                <Badge
                  variant={alert.severity === 'critical' ? 'destructive' : 'warning'}
                >
                  {ALERT_SEVERITY_LABELS[alert.severity]}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-slate-400 mb-1">当前状态</p>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${ALERT_STATUS_COLORS[alert.status]}`}
                  />
                  <span className="text-sm text-slate-200">
                    {ALERT_STATUS_LABELS[alert.status]}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-400 mb-1">触发时间</p>
                <p className="text-sm text-slate-200">{formatDate(alert.timestamp)}</p>
              </div>
            </div>

            <div className="p-4 bg-slate-700/30 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-slate-400">关联模拟任务</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-sky-400 hover:text-sky-300"
                  onClick={() => navigate(`/simulations/${alert.simulationId}`)}
                >
                  <ExternalLink className="w-3 h-3 mr-1" />
                  查看详情
                </Button>
              </div>
              <p className="text-sm font-mono text-slate-200 bg-slate-800 p-2 rounded">
                {alert.simulationId}
              </p>
            </div>

            <div className="p-4 bg-slate-700/30 rounded-lg">
              <p className="text-sm text-slate-400 mb-2">预警消息</p>
              <p className="text-sm text-slate-200">{alert.message}</p>
            </div>

            {currentValue !== undefined && threshold !== undefined && (
              <div className="p-4 bg-slate-700/30 rounded-lg">
                <p className="text-sm text-slate-400 mb-3">数值对比</p>
                <div className="flex items-center gap-6">
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 mb-1">当前值</p>
                    <p className={`text-2xl font-bold ${
                      alert.severity === 'critical' ? 'text-red-500' : 'text-amber-500'
                    }`}>
                      {currentValue}{valueUnit}
                    </p>
                  </div>
                  <div className="text-slate-500 text-2xl">/</div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 mb-1">阈值</p>
                    <p className="text-2xl font-bold text-slate-400">
                      {threshold}{valueUnit}
                    </p>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-500 mb-1">超出</p>
                    <p className="text-2xl font-bold text-orange-500">
                      {((currentValue - threshold) / threshold * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="text-sm text-slate-400 mb-2 block">复核意见</label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="请输入复核意见"
                rows={3}
              />
            </div>
          </div>

          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            {alert.status === 'pending' && (
              <Button
                variant="secondary"
                onClick={() => setShowAdjustDialog(true)}
                leftIcon={<Settings className="w-4 h-4" />}
              >
                需要调整
              </Button>
            )}
            <Button
              variant="secondary"
              onClick={() => onReview('reviewed', comment)}
              isLoading={isLoading}
              leftIcon={<CheckSquare className="w-4 h-4" />}
            >
              标记已复核
            </Button>
            <Button
              variant="primary"
              onClick={() => onReview('resolved', comment)}
              isLoading={isLoading}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              标记已解决
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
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
                参数范围：{paramConfig?.min} - {paramConfig?.max} {paramConfig?.unit}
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
              {adjustValue && paramConfig && (
                parseFloat(adjustValue) < paramConfig.min || parseFloat(adjustValue) > paramConfig.max
              ) && (
                <p className="text-xs text-red-400 mt-1">
                  值必须在 {paramConfig?.min} 到 {paramConfig?.max} 之间
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-2">
                调整原因 <span className="text-red-400">*</span>
              </label>
              <Textarea
                placeholder="请说明调整参数的原因..."
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <ModalFooter>
            <Button
              variant="outline"
              onClick={() => setShowAdjustDialog(false)}
            >
              取消
            </Button>
            <Button
              variant="primary"
              onClick={handleAdjustSubmit}
              disabled={
                !adjustValue ||
                !adjustReason ||
                (paramConfig ? parseFloat(adjustValue) < paramConfig.min || parseFloat(adjustValue) > paramConfig.max : false)
              }
              isLoading={isLoading}
            >
              确认调整并重试
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
}

interface AlertCardProps {
  alert: Alert;
  simulationName?: string;
  selected: boolean;
  onSelect: () => void;
  onView: () => void;
}

function AlertCard({ alert, simulationName, selected, onSelect, onView }: AlertCardProps) {
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getCurrentValue = () => {
    if (alert.type === 'gain_oscillation') {
      return alert.data.gainOscillation;
    }
    if (alert.type === 'energy_spread') {
      return alert.data.energySpread;
    }
    return undefined;
  };

  const currentValue = getCurrentValue();
  const threshold = alert.data.threshold;
  const valueUnit = alert.type === 'gain_oscillation' ? '%' : '';

  return (
    <Card className={`hover:border-sky-500/50 transition-colors ${
      selected ? 'border-sky-500' : ''
    }`}>
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <button
            onClick={onSelect}
            className="mt-1 flex-shrink-0 text-slate-400 hover:text-sky-400 transition-colors"
          >
            {selected ? (
              <CheckSquare className="w-5 h-5 text-sky-500" />
            ) : (
              <Square className="w-5 h-5" />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="font-mono text-xs">
                    #{alert.id.slice(-8)}
                  </Badge>
                  <Badge
                    variant={alert.severity === 'critical' ? 'destructive' : 'warning'}
                  >
                    {ALERT_SEVERITY_LABELS[alert.severity]}
                  </Badge>
                  <Badge variant="info">
                    {ALERT_TYPE_LABELS[alert.type]}
                  </Badge>
                </div>
                <h3 className="font-semibold text-slate-100">
                  {simulationName || '模拟任务'}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${ALERT_STATUS_COLORS[alert.status]}`}
                />
                <span className="text-sm text-slate-400">
                  {ALERT_STATUS_LABELS[alert.status]}
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-300 mb-3 line-clamp-2">
              {alert.message}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Clock className="w-4 h-4" />
                {formatDate(alert.timestamp)}
              </div>
              {currentValue !== undefined && threshold !== undefined && (
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">数值：</span>
                  <span className={`font-medium ${
                    alert.severity === 'critical' ? 'text-red-400' : 'text-amber-400'
                  }`}>
                    {currentValue}{valueUnit}
                  </span>
                  <span className="text-slate-500">/</span>
                  <span className="text-slate-400">
                    {threshold}{valueUnit}
                  </span>
                </div>
              )}
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<Eye className="w-4 h-4" />}
            onClick={onView}
          >
            复核
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Alerts() {
  const navigate = useNavigate();
  const {
    alerts,
    getAlerts,
    reviewAlert,
    adjustAndRestart,
    connectWebSocket,
    disconnectWebSocket,
    isLoading,
  } = useSimulationStore();

  const [typeFilter, setTypeFilter] = useState<AlertType | 'all'>('all');
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AlertStatus | 'all'>('all');
  const [searchText, setSearchText] = useState('');
  const [selectedAlerts, setSelectedAlerts] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [toast, setToast] = useState<{ open: boolean; variant: 'success' | 'destructive' | 'info'; title: string; description?: string }>({
    open: false,
    variant: 'info',
    title: '',
    description: '',
  });

  useEffect(() => {
    getAlerts();
    connectWebSocket();
    return () => disconnectWebSocket();
  }, [getAlerts, connectWebSocket, disconnectWebSocket]);

  const showToast = (variant: 'success' | 'destructive' | 'info', title: string, description?: string) => {
    setToast({ open: true, variant, title, description });
    setTimeout(() => setToast((prev) => ({ ...prev, open: false })), 3000);
  };

  const filteredAlerts = alerts.filter((alert) => {
    if (typeFilter !== 'all' && alert.type !== typeFilter) return false;
    if (severityFilter !== 'all' && alert.severity !== severityFilter) return false;
    if (statusFilter !== 'all' && alert.status !== statusFilter) return false;
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      return (
        alert.id.toLowerCase().includes(searchLower) ||
        alert.message.toLowerCase().includes(searchLower) ||
        alert.simulationId.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  const stats = {
    total: alerts.length,
    pending: alerts.filter((a) => a.status === 'pending').length,
    warning: alerts.filter((a) => a.severity === 'warning').length,
    critical: alerts.filter((a) => a.severity === 'critical').length,
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedAlerts);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedAlerts(newSelected);
  };

  const selectAll = () => {
    if (selectedAlerts.size === filteredAlerts.length) {
      setSelectedAlerts(new Set());
    } else {
      setSelectedAlerts(new Set(filteredAlerts.map((a) => a.id)));
    }
  };

  const handleMarkAsRead = async () => {
    for (const id of selectedAlerts) {
      try {
        await reviewAlert(id, 'reviewed', '批量标记已读');
      } catch {
        // error handled in store
      }
    }
    setSelectedAlerts(new Set());
    showToast('success', '批量操作完成', `已标记 ${selectedAlerts.size} 条预警为已读`);
  };

  const handleRefresh = () => {
    getAlerts();
    showToast('info', '已刷新预警列表');
  };

  const openDialog = (alert: Alert) => {
    setSelectedAlert(alert);
    setDialogOpen(true);
  };

  const handleReview = async (status: 'reviewed' | 'resolved', comment: string) => {
    if (!selectedAlert) return;
    try {
      await reviewAlert(selectedAlert.id, status, comment);
      setDialogOpen(false);
      setSelectedAlert(null);
      showToast('success', status === 'reviewed' ? '已标记为已复核' : '已标记为已解决');
    } catch (e) {
      showToast('destructive', '操作失败', '复核操作失败，请重试');
    }
  };

  const handleAdjust = async (parameterName: string, newValue: number, reason: string) => {
    if (!selectedAlert) return;
    try {
      await adjustAndRestart(selectedAlert.simulationId, parameterName, newValue, reason);
      setDialogOpen(false);
      setSelectedAlert(null);
      await getAlerts();
      showToast('success', '参数调整成功', '模拟任务已重新启动');
    } catch (e) {
      showToast('destructive', '调整失败', '参数调整失败，请重试');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">预警中心</h1>
            <p className="text-slate-400">监控和处理系统预警信息</p>
          </div>
          <div className="flex items-center gap-3">
            {selectedAlerts.size > 0 && (
              <Button
                variant="secondary"
                leftIcon={<CheckSquare className="w-4 h-4" />}
                onClick={handleMarkAsRead}
                isLoading={isLoading}
              >
                批量标记已读 ({selectedAlerts.size})
              </Button>
            )}
            <Button
              variant="outline"
              leftIcon={<RefreshCw className="w-4 h-4" />}
              onClick={handleRefresh}
              isLoading={isLoading}
            >
              刷新
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="预警总数"
            value={stats.total}
            icon={Bell}
            color="text-sky-500"
            bg="bg-sky-500/10"
          />
          <StatCard
            label="待处理"
            value={stats.pending}
            icon={Clock}
            color="text-orange-500"
            bg="bg-orange-500/10"
          />
          <StatCard
            label="警告"
            value={stats.warning}
            icon={AlertTriangle}
            color="text-amber-500"
            bg="bg-amber-500/10"
          />
          <StatCard
            label="严重"
            value={stats.critical}
            icon={AlertOctagon}
            color="text-red-500"
            bg="bg-red-500/10"
          />
        </div>

        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <span className="text-sm text-slate-400">筛选：</span>
              </div>

              <div className="w-48">
                <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as AlertType | 'all')}>
                  <SelectTrigger>
                    <SelectValue placeholder="预警类型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部类型</SelectItem>
                    <SelectItem value="gain_oscillation">{ALERT_TYPE_LABELS.gain_oscillation}</SelectItem>
                    <SelectItem value="energy_spread">{ALERT_TYPE_LABELS.energy_spread}</SelectItem>
                    <SelectItem value="other">{ALERT_TYPE_LABELS.other}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-40">
                <Select value={severityFilter} onValueChange={(v) => setSeverityFilter(v as AlertSeverity | 'all')}>
                  <SelectTrigger>
                    <SelectValue placeholder="严重级别" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部级别</SelectItem>
                    <SelectItem value="warning">{ALERT_SEVERITY_LABELS.warning}</SelectItem>
                    <SelectItem value="critical">{ALERT_SEVERITY_LABELS.critical}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-40">
                <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as AlertStatus | 'all')}>
                  <SelectTrigger>
                    <SelectValue placeholder="状态" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部状态</SelectItem>
                    <SelectItem value="pending">{ALERT_STATUS_LABELS.pending}</SelectItem>
                    <SelectItem value="reviewed">{ALERT_STATUS_LABELS.reviewed}</SelectItem>
                    <SelectItem value="resolved">{ALERT_STATUS_LABELS.resolved}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1 min-w-[200px]">
                <Input
                  placeholder="搜索预警ID或消息..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  leftIcon={<Activity className="w-4 h-4" />}
                />
              </div>

              {filteredAlerts.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={selectedAlerts.size === filteredAlerts.length ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  onClick={selectAll}
                >
                  全选
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {isLoading && filteredAlerts.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : filteredAlerts.length > 0 ? (
          <div className="grid gap-4">
            {filteredAlerts.map((alert) => (
              <AlertCard
                key={alert.id}
                alert={alert}
                simulationName={`模拟任务 ${alert.simulationId.slice(-8)}`}
                selected={selectedAlerts.has(alert.id)}
                onSelect={() => toggleSelect(alert.id)}
                onView={() => openDialog(alert)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <AlertCircle className="w-16 h-16 mb-4 text-slate-600" />
            <p className="text-lg font-medium">暂无预警信息</p>
            <p className="text-sm">当前筛选条件下没有预警记录</p>
          </div>
        )}

        <ReviewDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          alert={selectedAlert}
          onReview={handleReview}
          onAdjust={handleAdjust}
          isLoading={isLoading}
        />
      </div>

      {toast.open && (
        <div className="fixed top-4 right-4 z-[100]">
          <Toast variant={toast.variant}>
            <div className="grid gap-1">
              <ToastTitle>{toast.title}</ToastTitle>
              {toast.description && <ToastDescription>{toast.description}</ToastDescription>}
            </div>
          </Toast>
        </div>
      )}
    </div>
  );
}
