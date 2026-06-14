import { useState, useEffect } from 'react';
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
  isLoading: boolean;
}

function ReviewDialog({
  open,
  onOpenChange,
  alert,
  onReview,
  isLoading,
}: ReviewDialogProps) {
  const [comment, setComment] = useState('');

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

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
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
  const {
    alerts,
    getAlerts,
    reviewAlert,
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

  useEffect(() => {
    getAlerts();
    connectWebSocket();
    return () => disconnectWebSocket();
  }, [getAlerts, connectWebSocket, disconnectWebSocket]);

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
  };

  const handleRefresh = () => {
    getAlerts();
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
    } catch {
      // error handled in store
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
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
