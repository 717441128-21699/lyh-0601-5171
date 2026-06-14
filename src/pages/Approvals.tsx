import { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  FileCheck,
  User,
  Calendar,
  AlertCircle,
  Eye,
} from 'lucide-react';
import {
  SIMULATION_STATUS_LABELS,
  SIMULATION_STATUS_COLORS,
  USER_ROLE_LABELS,
  type Simulation,
  type Approval,
} from '../../shared/index.js';
import { useAuthStore, useSimulationStore } from '../store';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs';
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

const getApprovalType = (status: Simulation['status']): 'beam_quality' | 'radiation_performance' | null => {
  if (status === 'awaiting_beam_approval') return 'beam_quality';
  if (status === 'awaiting_radiation_approval') return 'radiation_performance';
  return null;
};

const APPROVAL_TYPE_LABELS: Record<string, string> = {
  beam_quality: '束流品质审批',
  radiation_performance: '辐射性能确认',
};

const APPROVAL_TYPE_ROLES: Record<string, string> = {
  beam_quality: 'accelerator_physicist',
  radiation_performance: 'experiment_lead',
};

interface ApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  simulation: Simulation | null;
  onApprove: (comments: string) => void;
  onReject: (comments: string) => void;
  isLoading: boolean;
}

function ApprovalDialog({
  open,
  onOpenChange,
  simulation,
  onApprove,
  onReject,
  isLoading,
}: ApprovalDialogProps) {
  const [comments, setComments] = useState('');

  if (!simulation) return null;

  const approvalType = getApprovalType(simulation.status);
  const approvalTypeLabel = approvalType ? APPROVAL_TYPE_LABELS[approvalType] : '';
  const requiredRole = approvalType ? APPROVAL_TYPE_ROLES[approvalType] : '';
  const requiredRoleLabel = requiredRole ? USER_ROLE_LABELS[requiredRole as keyof typeof USER_ROLE_LABELS] : '';

  const handleApprove = () => {
    onApprove(comments);
    setComments('');
  };

  const handleReject = () => {
    onReject(comments);
    setComments('');
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-2xl">
        <ModalHeader>
          <ModalTitle className="flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-sky-500" />
            {approvalTypeLabel}
          </ModalTitle>
          <ModalDescription>
            任务：{simulation.name}
          </ModalDescription>
        </ModalHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 p-4 bg-slate-700/30 rounded-lg">
            <div>
              <p className="text-sm text-slate-400 mb-1">任务状态</p>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${SIMULATION_STATUS_COLORS[simulation.status]}`}
                />
                <span className="text-sm text-slate-200">
                  {SIMULATION_STATUS_LABELS[simulation.status]}
                </span>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">申请时间</p>
              <p className="text-sm text-slate-200">{formatDate(simulation.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">创建人</p>
              <p className="text-sm text-slate-200">{simulation.createdBy}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">审批角色</p>
              <p className="text-sm text-slate-200">{requiredRoleLabel}</p>
            </div>
          </div>

          <div className="p-4 bg-slate-700/30 rounded-lg">
            <p className="text-sm text-slate-400 mb-2">任务描述</p>
            <p className="text-sm text-slate-200">{simulation.description || '暂无描述'}</p>
          </div>

          <div className="p-4 bg-slate-700/30 rounded-lg">
            <p className="text-sm text-slate-400 mb-2">电子束参数</p>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <span className="text-slate-500">能量：</span>
                <span className="text-slate-200">{simulation.electronBeamParams.energy} GeV</span>
              </div>
              <div>
                <span className="text-slate-500">能散：</span>
                <span className="text-slate-200">{simulation.electronBeamParams.energySpread}</span>
              </div>
              <div>
                <span className="text-slate-500">峰流：</span>
                <span className="text-slate-200">{simulation.electronBeamParams.peakCurrent} A</span>
              </div>
              <div>
                <span className="text-slate-500">发射度X：</span>
                <span className="text-slate-200">{simulation.electronBeamParams.emittanceX} mm·mrad</span>
              </div>
              <div>
                <span className="text-slate-500">发射度Y：</span>
                <span className="text-slate-200">{simulation.electronBeamParams.emittanceY} mm·mrad</span>
              </div>
              <div>
                <span className="text-slate-500">束长：</span>
                <span className="text-slate-200">{simulation.electronBeamParams.bunchLength} fs</span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-sm text-slate-400 mb-2 block">审批意见</label>
            <Textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="请输入审批意见（可选）"
              rows={4}
            />
          </div>
        </div>

        <ModalFooter>
          <Button
            variant="destructive"
            onClick={handleReject}
            isLoading={isLoading}
            leftIcon={<XCircle className="w-4 h-4" />}
          >
            拒绝
          </Button>
          <Button
            variant="primary"
            onClick={handleApprove}
            isLoading={isLoading}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            批准
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

interface TaskCardProps {
  simulation: Simulation;
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
}

function TaskCard({ simulation, onView, onApprove, onReject }: TaskCardProps) {
  const approvalType = getApprovalType(simulation.status);
  const approvalTypeLabel = approvalType ? APPROVAL_TYPE_LABELS[approvalType] : '';
  const requiredRole = approvalType ? APPROVAL_TYPE_ROLES[approvalType] : '';

  const { user } = useAuthStore();
  const canApprove = user?.role === requiredRole || user?.role === 'chief_scientist' || user?.role === 'admin';

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card className="hover:border-sky-500/50 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="font-semibold text-slate-100">{simulation.name}</h3>
              <Badge variant="warning">
                {approvalTypeLabel}
              </Badge>
            </div>
            <p className="text-sm text-slate-400 line-clamp-2 mb-3">
              {simulation.description || '暂无描述'}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Clock className="w-4 h-4" />
                {formatDate(simulation.createdAt)}
              </div>
              <div className="flex items-center gap-1.5 text-slate-400">
                <User className="w-4 h-4" />
                {simulation.createdBy}
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${SIMULATION_STATUS_COLORS[simulation.status]}`}
                />
                <span className="text-slate-400">
                  {SIMULATION_STATUS_LABELS[simulation.status]}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-700">
          <div className="text-xs text-slate-500">
            需要 {USER_ROLE_LABELS[requiredRole as keyof typeof USER_ROLE_LABELS]} 审批
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Eye className="w-4 h-4" />}
              onClick={onView}
            >
              查看详情
            </Button>
            {canApprove && (
              <>
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={<XCircle className="w-4 h-4" />}
                  onClick={onReject}
                >
                  拒绝
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  onClick={onApprove}
                >
                  批准
                </Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface ApprovedCardProps {
  approval: Approval;
  simulationName?: string;
}

function ApprovedCard({ approval, simulationName }: ApprovedCardProps) {
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card className="hover:border-sky-500/50 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="font-semibold text-slate-100">{simulationName || '模拟任务'}</h3>
              <Badge
                variant={approval.status === 'approved' ? 'success' : 'destructive'}
              >
                {approval.status === 'approved' ? '已批准' : '已拒绝'}
              </Badge>
            </div>
            <p className="text-sm text-slate-400 mb-3">
              {APPROVAL_TYPE_LABELS[approval.type]}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5 text-slate-400">
                <Calendar className="w-4 h-4" />
                {formatDate(approval.createdAt)}
              </div>
              <div className="flex items-center gap-1.5 text-slate-400">
                <User className="w-4 h-4" />
                {approval.approverName}
              </div>
            </div>
          </div>
          <div className={
            approval.status === 'approved'
              ? 'text-green-500'
              : 'text-red-500'
          }>
            {approval.status === 'approved' ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              <XCircle className="w-6 h-6" />
            )}
          </div>
        </div>

        {approval.comments && (
          <div className="pt-4 border-t border-slate-700">
            <p className="text-xs text-slate-500 mb-1">审批意见</p>
            <p className="text-sm text-slate-300">{approval.comments}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Approvals() {
  const { user } = useAuthStore();
  const {
    pendingApprovals,
    currentApprovals,
    simulations,
    getPendingApprovals,
    getSimulations,
    getSimulation,
    approveBeamQuality,
    approveRadiationPerformance,
    isLoading,
  } = useSimulationStore();

  const [activeTab, setActiveTab] = useState('pending');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSimulation, setSelectedSimulation] = useState<Simulation | null>(null);
  const [quickAction, setQuickAction] = useState<'approve' | 'reject' | null>(null);
  const [comments, setComments] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      await Promise.all([
        getPendingApprovals(),
        getSimulations({ pageSize: 100 }),
      ]);
    };
    fetchData();
  }, [getPendingApprovals, getSimulations]);

  useEffect(() => {
    if (activeTab === 'approved' && simulations.length > 0) {
      const fetchApprovals = async () => {
        for (const sim of simulations) {
          if (sim.status === 'approved' || sim.status === 'completed') {
            try {
              await getSimulation(sim.id);
            } catch {
              // ignore
            }
          }
        }
      };
      fetchApprovals();
    }
  }, [activeTab, simulations, getSimulation]);

  const filteredPending = pendingApprovals.filter((sim) => {
    const approvalType = getApprovalType(sim.status);
    if (!approvalType) return false;
    const requiredRole = APPROVAL_TYPE_ROLES[approvalType];
    return user?.role === requiredRole || user?.role === 'chief_scientist' || user?.role === 'admin';
  });

  const myApprovals = currentApprovals.filter(
    (approval) => approval.approverId === user?.id
  );

  const getSimulationName = (simulationId: string) => {
    const sim = simulations.find((s) => s.id === simulationId);
    return sim?.name;
  };

  const openDialog = (simulation: Simulation, action: 'approve' | 'reject' | null = null) => {
    setSelectedSimulation(simulation);
    setQuickAction(action);
    setDialogOpen(true);
  };

  const handleApprove = async (approvalComments: string) => {
    if (!selectedSimulation) return;

    const approvalType = getApprovalType(selectedSimulation.status);
    if (!approvalType) return;

    try {
      if (approvalType === 'beam_quality') {
        await approveBeamQuality(selectedSimulation.id, true, approvalComments);
      } else {
        await approveRadiationPerformance(selectedSimulation.id, true, approvalComments);
      }
      setDialogOpen(false);
      setSelectedSimulation(null);
      await getPendingApprovals();
    } catch {
      // error handled in store
    }
  };

  const handleReject = async (approvalComments: string) => {
    if (!selectedSimulation) return;

    const approvalType = getApprovalType(selectedSimulation.status);
    if (!approvalType) return;

    try {
      if (approvalType === 'beam_quality') {
        await approveBeamQuality(selectedSimulation.id, false, approvalComments);
      } else {
        await approveRadiationPerformance(selectedSimulation.id, false, approvalComments);
      }
      setDialogOpen(false);
      setSelectedSimulation(null);
      await getPendingApprovals();
    } catch {
      // error handled in store
    }
  };

  const handleQuickAction = async () => {
    if (!quickAction) return;
    if (quickAction === 'approve') {
      await handleApprove(comments);
    } else {
      await handleReject(comments);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">审批中心</h1>
            <p className="text-slate-400">管理您的审批任务和历史记录</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              待我审批
              {filteredPending.length > 0 && (
                <Badge variant="warning" className="ml-1">
                  {filteredPending.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="approved" className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              已审批
              {myApprovals.length > 0 && (
                <Badge variant="info" className="ml-1">
                  {myApprovals.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            {isLoading && filteredPending.length === 0 ? (
              <div className="flex items-center justify-center py-20">
                <Spinner size="lg" />
              </div>
            ) : filteredPending.length > 0 ? (
              <div className="grid gap-4">
                {filteredPending.map((simulation) => (
                  <TaskCard
                    key={simulation.id}
                    simulation={simulation}
                    onView={() => openDialog(simulation)}
                    onApprove={() => openDialog(simulation, 'approve')}
                    onReject={() => openDialog(simulation, 'reject')}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                <CheckCircle2 className="w-16 h-16 mb-4 text-green-500/30" />
                <p className="text-lg font-medium">暂无待审批任务</p>
                <p className="text-sm">所有任务都已处理完毕</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="approved">
            {isLoading && myApprovals.length === 0 ? (
              <div className="flex items-center justify-center py-20">
                <Spinner size="lg" />
              </div>
            ) : myApprovals.length > 0 ? (
              <div className="grid gap-4">
                {myApprovals.map((approval) => (
                  <ApprovedCard
                    key={approval.id}
                    approval={approval}
                    simulationName={getSimulationName(approval.simulationId)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                <AlertCircle className="w-16 h-16 mb-4 text-slate-600" />
                <p className="text-lg font-medium">暂无已审批记录</p>
                <p className="text-sm">您还没有处理过任何审批任务</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <ApprovalDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          simulation={selectedSimulation}
          onApprove={handleApprove}
          onReject={handleReject}
          isLoading={isLoading}
        />

        {quickAction && selectedSimulation && (
          <Modal
            open={dialogOpen && !!quickAction}
            onOpenChange={(open) => {
              if (!open) {
                setDialogOpen(false);
                setQuickAction(null);
                setSelectedSimulation(null);
              }
            }}
          >
            <ModalContent>
              <ModalHeader>
                <ModalTitle className="flex items-center gap-2">
                  {quickAction === 'approve' ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500" />
                  )}
                  {quickAction === 'approve' ? '确认批准' : '确认拒绝'}
                </ModalTitle>
                <ModalDescription>
                  {quickAction === 'approve'
                    ? '确定要批准此任务吗？'
                    : '确定要拒绝此任务吗？'}
                </ModalDescription>
              </ModalHeader>
              <div className="space-y-4">
                <p className="text-slate-200 font-medium">
                  {selectedSimulation.name}
                </p>
                <div>
                  <label className="text-sm text-slate-400 mb-2 block">审批意见</label>
                  <Textarea
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="请输入审批意见（可选）"
                    rows={3}
                  />
                </div>
              </div>
              <ModalFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogOpen(false);
                    setQuickAction(null);
                    setSelectedSimulation(null);
                    setComments('');
                  }}
                >
                  取消
                </Button>
                <Button
                  variant={quickAction === 'approve' ? 'primary' : 'destructive'}
                  onClick={handleQuickAction}
                  isLoading={isLoading}
                >
                  {quickAction === 'approve' ? '确认批准' : '确认拒绝'}
                </Button>
              </ModalFooter>
            </ModalContent>
          </Modal>
        )}
      </div>
    </div>
  );
}
