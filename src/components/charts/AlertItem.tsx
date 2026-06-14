import { AlertTriangle, Clock, CheckCircle, Eye, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ALERT_TYPE_LABELS,
  ALERT_SEVERITY_LABELS,
} from '../../../shared/index.js';
import type { Alert, AlertSeverity, AlertStatus } from '../../../shared/index.js';

interface AlertItemProps {
  alert: Alert;
  onView?: (alert: Alert) => void;
  onResolve?: (alert: Alert) => void;
  onDismiss?: (alert: Alert) => void;
  className?: string;
}

const SEVERITY_CONFIG: Record<AlertSeverity, { bg: string; border: string; icon: string; text: string }> = {
  warning: {
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/30',
    icon: 'text-yellow-500',
    text: 'text-yellow-400',
  },
  critical: {
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    icon: 'text-red-500',
    text: 'text-red-400',
  },
};

const STATUS_CONFIG: Record<AlertStatus, { label: string; color: string; icon: React.ElementType }> = {
  pending: {
    label: '待处理',
    color: 'text-yellow-400 bg-yellow-500/20',
    icon: Clock,
  },
  reviewed: {
    label: '已查看',
    color: 'text-blue-400 bg-blue-500/20',
    icon: Eye,
  },
  resolved: {
    label: '已解决',
    color: 'text-green-400 bg-green-500/20',
    icon: CheckCircle,
  },
};

function formatTime(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  if (hours < 24) return `${hours} 小时前`;
  if (days < 7) return `${days} 天前`;

  return date.toLocaleDateString('zh-CN');
}

export default function AlertItem({
  alert,
  onView,
  onResolve,
  onDismiss,
  className,
}: AlertItemProps) {
  const severityConfig = SEVERITY_CONFIG[alert.severity];
  const statusConfig = STATUS_CONFIG[alert.status];
  const StatusIcon = statusConfig.icon;

  return (
    <div
      className={cn(
        'p-4 rounded-xl border transition-all duration-200',
        'hover:shadow-lg hover:shadow-[#0EA5E9]/5',
        'bg-[#1E293B]',
        severityConfig.border,
        severityConfig.bg,
        alert.status === 'resolved' && 'opacity-70',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
            severityConfig.bg,
            severityConfig.border,
            'border'
          )}
        >
          <AlertTriangle className={severityConfig.icon} size={20} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-xs font-medium',
                  severityConfig.bg,
                  severityConfig.text
                )}
              >
                {ALERT_SEVERITY_LABELS[alert.severity]}
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#334155] text-[#94A3B8]">
                {ALERT_TYPE_LABELS[alert.type]}
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1',
                  statusConfig.color
                )}
              >
                <StatusIcon size={12} />
                {statusConfig.label}
              </span>
            </div>
            <span className="text-xs text-[#94A3B8] flex-shrink-0">
              {formatTime(alert.timestamp)}
            </span>
          </div>

          <h4 className="font-medium text-[#F1F5F9] mb-1">
            {alert.message}
          </h4>

          <div className="text-sm text-[#94A3B8] space-y-1">
            <p>模拟任务 ID: <span className="text-[#0EA5E9]">{alert.simulationId}</span></p>
            {alert.data.gainOscillation !== undefined && (
              <p>
                增益震荡: 
                <span className={cn(
                  'font-mono ml-1',
                  alert.data.threshold && alert.data.gainOscillation > alert.data.threshold
                    ? 'text-red-400'
                    : 'text-yellow-400'
                )}>
                  {(alert.data.gainOscillation * 100).toFixed(2)}%
                </span>
                {alert.data.threshold && (
                  <span className="text-[#64748B]"> / 阈值 {(alert.data.threshold * 100).toFixed(0)}%</span>
                )}
              </p>
            )}
            {alert.data.energySpread !== undefined && (
              <p>
                能量散度: 
                <span className={cn(
                  'font-mono ml-1',
                  alert.data.threshold && alert.data.energySpread > alert.data.threshold
                    ? 'text-red-400'
                    : 'text-yellow-400'
                )}>
                  {alert.data.energySpread.toExponential(2)}
                </span>
                {alert.data.threshold && (
                  <span className="text-[#64748B]"> / 阈值 {alert.data.threshold.toExponential(0)}</span>
                )}
              </p>
            )}
          </div>

          {alert.status !== 'resolved' && (
            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-[#334155]">
              {onView && (
                <button
                  onClick={() => onView(alert)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
                           bg-[#334155] text-[#F1F5F9] hover:bg-[#475569] transition-colors"
                >
                  <Eye size={14} />
                  查看详情
                </button>
              )}
              {onResolve && alert.status === 'pending' && (
                <button
                  onClick={() => onResolve(alert)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
                           bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors"
                >
                  <CheckCircle size={14} />
                  标记解决
                </button>
              )}
              {onDismiss && alert.status !== 'resolved' && (
                <button
                  onClick={() => onDismiss(alert)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
                           bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors ml-auto"
                >
                  <XCircle size={14} />
                  忽略
                </button>
              )}
            </div>
          )}

          {alert.reviewedBy && (
            <div className="mt-3 pt-3 border-t border-[#334155] text-xs text-[#64748B]">
              {alert.status === 'resolved' ? '解决人' : '查看人'}: {alert.reviewedBy}
              {alert.reviewedAt && ` · ${new Date(alert.reviewedAt).toLocaleString('zh-CN')}`}
              {alert.reviewComment && (
                <p className="mt-1 text-[#94A3B8]">备注: {alert.reviewComment}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
