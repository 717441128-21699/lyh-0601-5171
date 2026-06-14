import { useState, useEffect } from 'react';
import {
  Lightbulb,
  RefreshCw,
  Eye,
  Play,
  CheckCircle2,
  Zap,
  TrendingUp,
  Percent,
  Target,
  Calendar,
  Settings2,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import {
  type Recommendation,
  type RecommendationType,
} from '../../shared/index.js';
import { useSimulationStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalDescription,
  ModalFooter,
} from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';

const RECOMMENDATION_TYPE_LABELS: Record<RecommendationType, string> = {
  undulator_taper: '波荡器锥度曲线',
  electron_chirp: '电子束啁啾方案',
};

const RECOMMENDATION_TYPE_COLORS: Record<RecommendationType, string> = {
  undulator_taper: 'bg-purple-500/20 text-purple-400',
  electron_chirp: 'bg-cyan-500/20 text-cyan-400',
};

interface DetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recommendation: Recommendation | null;
  onApply: () => void;
  isLoading: boolean;
}

function DetailDialog({
  open,
  onOpenChange,
  recommendation,
  onApply,
  isLoading,
}: DetailDialogProps) {
  const [showParams, setShowParams] = useState(false);

  if (!recommendation) return null;

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatValue = (value: number, type: string) => {
    if (type === 'saturationPower') return `${value.toFixed(2)} GW`;
    if (type === 'efficiency') return `${(value * 100).toFixed(2)}%`;
    if (type === 'confidence') return `${(value * 100).toFixed(1)}%`;
    if (type === 'historicalSuccessRate') return `${(value * 100).toFixed(1)}%`;
    return value.toString();
  };

  const getParamLabel = (key: string) => {
    const labels: Record<string, string> = {
      periodLength: '周期长度',
      peakField: '峰值磁场',
      segments: '段数',
      gap: '间隙',
      taperStart: '锥度起始',
      taperEnd: '锥度结束',
      energy: '能量',
      energySpread: '能散',
      chirp: '啁啾参数',
      compressionFactor: '压缩因子',
      bunchLength: '束长',
      peakCurrent: '峰流',
    };
    return labels[key] || key;
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-2xl">
        <ModalHeader>
          <ModalTitle className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-sky-500" />
            推荐方案详情
          </ModalTitle>
          <ModalDescription>
            {recommendation.name}
          </ModalDescription>
        </ModalHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 p-4 bg-slate-700/30 rounded-lg">
            <div>
              <p className="text-sm text-slate-400 mb-1">方案类型</p>
              <Badge className={RECOMMENDATION_TYPE_COLORS[recommendation.type]}>
                {RECOMMENDATION_TYPE_LABELS[recommendation.type]}
              </Badge>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">创建时间</p>
              <p className="text-sm text-slate-200">{formatDate(recommendation.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">应用状态</p>
              <Badge
                variant={recommendation.applied ? 'success' : 'secondary'}
              >
                {recommendation.applied ? '已应用' : '未应用'}
              </Badge>
            </div>
            {recommendation.appliedAt && (
              <div>
                <p className="text-sm text-slate-400 mb-1">应用时间</p>
                <p className="text-sm text-slate-200">{formatDate(recommendation.appliedAt)}</p>
              </div>
            )}
          </div>

          <div className="p-4 bg-slate-700/30 rounded-lg">
            <p className="text-sm text-slate-400 mb-2">方案描述</p>
            <p className="text-sm text-slate-200">{recommendation.description}</p>
          </div>

          <div className="p-4 bg-slate-700/30 rounded-lg">
            <p className="text-sm text-slate-400 mb-3">预测性能</p>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-2 bg-sky-500/10 rounded-xl flex items-center justify-center">
                  <Zap className="w-6 h-6 text-sky-500" />
                </div>
                <p className="text-xs text-slate-500 mb-1">饱和功率</p>
                <p className="text-xl font-bold text-slate-100">
                  {formatValue(recommendation.predictedPerformance.saturationPower, 'saturationPower')}
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-2 bg-green-500/10 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-500" />
                </div>
                <p className="text-xs text-slate-500 mb-1">效率</p>
                <p className="text-xl font-bold text-slate-100">
                  {formatValue(recommendation.predictedPerformance.efficiency, 'efficiency')}
                </p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-2 bg-purple-500/10 rounded-xl flex items-center justify-center">
                  <Target className="w-6 h-6 text-purple-500" />
                </div>
                <p className="text-xs text-slate-500 mb-1">置信度</p>
                <p className="text-xl font-bold text-slate-100">
                  {formatValue(recommendation.predictedPerformance.confidence, 'confidence')}
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-700/30 rounded-lg">
            <p className="text-sm text-slate-400 mb-3">历史成功率</p>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-400">成功率</span>
                  <span className="text-sm font-medium text-green-400">
                    {formatValue(recommendation.historicalSuccessRate, 'historicalSuccessRate')}
                  </span>
                </div>
                <div className="h-2 bg-slate-600 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 rounded-full transition-all"
                    style={{ width: `${recommendation.historicalSuccessRate * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-700/30 rounded-lg">
            <button
              onClick={() => setShowParams(!showParams)}
              className="w-full flex items-center justify-between text-sm text-slate-400 hover:text-slate-200 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Settings2 className="w-4 h-4" />
                参数详情
              </span>
              {showParams ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {showParams && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {Object.entries(recommendation.parameters).map(([key, value]) => (
                  <div key={key} className="flex justify-between text-sm">
                    <span className="text-slate-500">{getParamLabel(key)}：</span>
                    <span className="text-slate-200 font-mono">{value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <ModalFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            关闭
          </Button>
          {!recommendation.applied && (
            <Button
              variant="primary"
              onClick={onApply}
              isLoading={isLoading}
              leftIcon={<Play className="w-4 h-4" />}
            >
              应用方案
            </Button>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

interface ApplyConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recommendation: Recommendation | null;
  onConfirm: () => void;
  isLoading: boolean;
}

function ApplyConfirmDialog({
  open,
  onOpenChange,
  recommendation,
  onConfirm,
  isLoading,
}: ApplyConfirmDialogProps) {
  if (!recommendation) return null;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent>
        <ModalHeader>
          <ModalTitle className="flex items-center gap-2">
            <Play className="w-5 h-5 text-sky-500" />
            确认应用方案
          </ModalTitle>
          <ModalDescription>
            应用此方案将创建新的模拟任务
          </ModalDescription>
        </ModalHeader>

        <div className="space-y-4">
          <p className="text-slate-200 font-medium">
            {recommendation.name}
          </p>

          <div className="p-4 bg-slate-700/30 rounded-lg">
            <p className="text-sm text-slate-400 mb-2">方案对比</p>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500 mb-1">饱和功率</p>
                <p className="text-lg font-bold text-sky-400">
                  {recommendation.predictedPerformance.saturationPower.toFixed(2)} GW
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">效率</p>
                <p className="text-lg font-bold text-green-400">
                  {(recommendation.predictedPerformance.efficiency * 100).toFixed(2)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">置信度</p>
                <p className="text-lg font-bold text-purple-400">
                  {(recommendation.predictedPerformance.confidence * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
            <div className="flex items-start gap-3">
              <div className="text-amber-500 mt-0.5">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-amber-400 mb-1">注意</p>
                <p className="text-sm text-amber-200/80">
                  应用此方案将根据推荐参数创建新的模拟任务。原模拟任务的数据将会保留。
                </p>
              </div>
            </div>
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
            variant="primary"
            onClick={onConfirm}
            isLoading={isLoading}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            确认应用
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

interface RecommendationCardProps {
  recommendation: Recommendation;
  onView: () => void;
  onApply: () => void;
}

function RecommendationCard({ recommendation, onView, onApply }: RecommendationCardProps) {
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card className={`hover:border-sky-500/50 transition-colors ${
      recommendation.applied ? 'opacity-75' : ''
    }`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="font-semibold text-slate-100">{recommendation.name}</h3>
              <Badge className={RECOMMENDATION_TYPE_COLORS[recommendation.type]}>
                {RECOMMENDATION_TYPE_LABELS[recommendation.type]}
              </Badge>
              {recommendation.applied && (
                <Badge variant="success">
                  已应用
                </Badge>
              )}
            </div>
            <p className="text-sm text-slate-400 line-clamp-2 mb-3">
              {recommendation.description}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Calendar className="w-4 h-4" />
                {formatDate(recommendation.createdAt)}
              </div>
              <div className="flex items-center gap-1.5 text-slate-400">
                <Percent className="w-4 h-4" />
                历史成功率 {(recommendation.historicalSuccessRate * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4 p-3 bg-slate-700/20 rounded-lg">
          <div className="text-center">
            <p className="text-xs text-slate-500 mb-1">饱和功率</p>
            <p className="text-lg font-bold text-sky-400">
              {recommendation.predictedPerformance.saturationPower.toFixed(2)}
              <span className="text-xs ml-1">GW</span>
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500 mb-1">效率</p>
            <p className="text-lg font-bold text-green-400">
              {(recommendation.predictedPerformance.efficiency * 100).toFixed(2)}
              <span className="text-xs ml-1">%</span>
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500 mb-1">置信度</p>
            <p className="text-lg font-bold text-purple-400">
              {(recommendation.predictedPerformance.confidence * 100).toFixed(1)}
              <span className="text-xs ml-1">%</span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-700">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Eye className="w-4 h-4" />}
            onClick={onView}
          >
            查看详情
          </Button>
          {!recommendation.applied && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Play className="w-4 h-4" />}
              onClick={onApply}
            >
              应用方案
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Recommendations() {
  const {
    recommendations,
    getRecommendations,
    applyRecommendation,
    isLoading,
  } = useSimulationStore();

  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [selectedRecommendation, setSelectedRecommendation] = useState<Recommendation | null>(null);

  useEffect(() => {
    getRecommendations();
  }, [getRecommendations]);

  const handleRefresh = () => {
    getRecommendations();
  };

  const openDetail = (recommendation: Recommendation) => {
    setSelectedRecommendation(recommendation);
    setDetailDialogOpen(true);
  };

  const openApplyConfirm = (recommendation: Recommendation) => {
    setSelectedRecommendation(recommendation);
    setApplyDialogOpen(true);
  };

  const handleApplyFromDetail = () => {
    setDetailDialogOpen(false);
    setApplyDialogOpen(true);
  };

  const handleApply = async () => {
    if (!selectedRecommendation) return;
    try {
      await applyRecommendation(selectedRecommendation.id);
      setApplyDialogOpen(false);
      setSelectedRecommendation(null);
      await getRecommendations();
    } catch {
      // error handled in store
    }
  };

  const sortedRecommendations = [...recommendations].sort((a, b) => {
    if (a.applied !== b.applied) return a.applied ? 1 : -1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">智能推荐</h1>
            <p className="text-slate-400">AI 生成的参数优化建议</p>
          </div>
          <Button
            variant="outline"
            leftIcon={<RefreshCw className="w-4 h-4" />}
            onClick={handleRefresh}
            isLoading={isLoading}
          >
            刷新推荐
          </Button>
        </div>

        {isLoading && sortedRecommendations.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : sortedRecommendations.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {sortedRecommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.id}
                recommendation={recommendation}
                onView={() => openDetail(recommendation)}
                onApply={() => openApplyConfirm(recommendation)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <Lightbulb className="w-16 h-16 mb-4 text-slate-600" />
            <p className="text-lg font-medium">暂无推荐方案</p>
            <p className="text-sm">系统正在分析数据，稍后会生成优化建议</p>
          </div>
        )}

        <DetailDialog
          open={detailDialogOpen}
          onOpenChange={setDetailDialogOpen}
          recommendation={selectedRecommendation}
          onApply={handleApplyFromDetail}
          isLoading={isLoading}
        />

        <ApplyConfirmDialog
          open={applyDialogOpen}
          onOpenChange={setApplyDialogOpen}
          recommendation={selectedRecommendation}
          onConfirm={handleApply}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
