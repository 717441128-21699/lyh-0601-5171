import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  RefreshCw,
  Download,
  Eye,
  Filter,
  X,
  ArrowUpDown,
} from 'lucide-react';
import {
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {
  SIMULATION_STATUS_LABELS,
  PRIORITY_LABELS,
  type Simulation,
  type SimulationStatus,
  type Priority,
} from '../../shared/index.js';
import { useSimulationStore } from '../store/index.js';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card.js';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../components/ui/Select.js';
import { DataTable } from '../components/ui/Table.js';
import { Progress } from '../components/ui/Progress.js';
import StatusBadge from '../components/charts/StatusBadge.js';
import { Badge } from '../components/ui/Badge.js';
import { Spinner } from '../components/ui/Spinner.js';

const STATUS_OPTIONS: { value: SimulationStatus | 'all'; label: string }[] = [
  { value: 'all', label: '全部状态' },
  { value: 'pending_validation', label: SIMULATION_STATUS_LABELS.pending_validation },
  { value: 'parsing_params', label: SIMULATION_STATUS_LABELS.parsing_params },
  { value: 'beam_transport', label: SIMULATION_STATUS_LABELS.beam_transport },
  { value: 'radiation_generation', label: SIMULATION_STATUS_LABELS.radiation_generation },
  { value: 'saturation_evaluation', label: SIMULATION_STATUS_LABELS.saturation_evaluation },
  { value: 'completed', label: SIMULATION_STATUS_LABELS.completed },
  { value: 'awaiting_beam_approval', label: SIMULATION_STATUS_LABELS.awaiting_beam_approval },
  { value: 'awaiting_radiation_approval', label: SIMULATION_STATUS_LABELS.awaiting_radiation_approval },
  { value: 'approved', label: SIMULATION_STATUS_LABELS.approved },
  { value: 'error', label: SIMULATION_STATUS_LABELS.error },
  { value: 'rolled_back', label: SIMULATION_STATUS_LABELS.rolled_back },
];

const PRIORITY_OPTIONS: { value: Priority | 'all'; label: string }[] = [
  { value: 'all', label: '全部优先级' },
  { value: 'low', label: PRIORITY_LABELS.low },
  { value: 'medium', label: PRIORITY_LABELS.medium },
  { value: 'high', label: PRIORITY_LABELS.high },
];

const PRIORITY_COLORS: Record<Priority, string> = {
  low: 'bg-slate-500',
  medium: 'bg-amber-500',
  high: 'bg-red-500',
};

export default function SimulationList() {
  const {
    simulations,
    pagination,
    isLoading,
    getSimulations,
    retrySimulation,
    downloadReport,
  } = useSimulationStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SimulationStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const params: {
      page?: number;
      pageSize?: number;
      status?: string;
      priority?: string;
      search?: string;
    } = {
      page: pagination.page,
      pageSize: pagination.pageSize,
    };
    if (statusFilter !== 'all') params.status = statusFilter;
    if (priorityFilter !== 'all') params.priority = priorityFilter;
    if (debouncedSearch) params.search = debouncedSearch;

    getSimulations(params);
  }, [getSimulations, pagination.page, pagination.pageSize, statusFilter, priorityFilter, debouncedSearch]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: '2-digit',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleRetry = async (id: string) => {
    try {
      await retrySimulation(id);
    } catch (error) {
      console.error('重试失败:', error);
    }
  };

  const handleDownloadReport = async (id: string) => {
    try {
      await downloadReport(id);
    } catch (error) {
      console.error('下载报告失败:', error);
    }
  };

  const handlePageChange = (page: number) => {
    useSimulationStore.setState({
      pagination: { ...pagination, page },
    });
  };

  const handlePageSizeChange = (pageSize: number) => {
    useSimulationStore.setState({
      pagination: { ...pagination, pageSize, page: 1 },
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
  };

  const columns: ColumnDef<Simulation>[] = useMemo(() => [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8 data-[state=open]:bg-accent"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          任务名称
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <Link
          to={`/simulations/${row.original.id}`}
          className="font-medium text-slate-100 hover:text-sky-400 transition-colors"
        >
          {row.original.name}
        </Link>
      ),
    },
    {
      accessorKey: 'status',
      header: '状态',
      cell: ({ row }) => (
        <StatusBadge status={row.original.status} size="sm" />
      ),
    },
    {
      accessorKey: 'priority',
      header: '优先级',
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${PRIORITY_COLORS[row.original.priority]}`} />
          <span className="text-sm text-slate-300">
            {PRIORITY_LABELS[row.original.priority]}
          </span>
        </span>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8 data-[state=open]:bg-accent"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          创建时间
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-sm text-slate-400">
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      accessorKey: 'progress',
      header: '进度',
      cell: ({ row }) => {
        const progress = row.original.progress;
        return (
          <div className="w-32">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-slate-400">
                {row.original.currentStep || ''}
              </span>
              <span className="text-xs font-medium text-slate-300">
                {progress}%
              </span>
            </div>
            <Progress value={progress} className="h-1.5" />
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: '操作',
      cell: ({ row }) => {
        const sim = row.original;
        const isFailed = sim.status === 'error' || sim.status === 'rolled_back';
        const isCompleted = sim.status === 'completed' || sim.status === 'approved';

        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Eye className="w-4 h-4" />}
              asChild={true}
            >
              <Link to={`/simulations/${sim.id}`} />
            </Button>
            {isFailed && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RefreshCw className="w-4 h-4" />}
                onClick={() => handleRetry(sim.id)}
              />
            )}
            {isCompleted && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Download className="w-4 h-4" />}
                onClick={() => handleDownloadReport(sim.id)}
              />
            )}
          </div>
        );
      },
    },
  ], [retrySimulation, downloadReport]);

  const filteredSimulations = useMemo(() => {
    return simulations.filter((sim) => {
      if (statusFilter !== 'all' && sim.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && sim.priority !== priorityFilter) return false;
      if (debouncedSearch && !sim.name.toLowerCase().includes(debouncedSearch.toLowerCase())) return false;
      return true;
    });
  }, [simulations, statusFilter, priorityFilter, debouncedSearch]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1600px] mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold mb-1">模拟任务列表</h1>
            <p className="text-slate-400 text-sm">
              管理和查看所有自由电子激光物理模拟任务
            </p>
          </div>
          <Button
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            asChild={true}
          >
            <Link to="/simulations/create">新建模拟任务</Link>
          </Button>
        </div>

        <Card className="mb-6">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Filter className="w-4 h-4 text-sky-500" />
                筛选条件
              </CardTitle>
              {(statusFilter !== 'all' || priorityFilter !== 'all' || searchQuery) && (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<X className="w-4 h-4" />}
                  onClick={handleResetFilters}
                >
                  重置筛选
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-slate-400 mb-2">搜索任务名称</label>
                <Input
                  placeholder="输入任务名称搜索..."
                  leftIcon={<Search className="w-4 h-4" />}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-2">状态筛选</label>
                <Select
                  value={statusFilter}
                  onValueChange={(value) => setStatusFilter(value as SimulationStatus | 'all')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-2">优先级筛选</label>
                <Select
                  value={priorityFilter}
                  onValueChange={(value) => setPriorityFilter(value as Priority | 'all')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">模拟任务</CardTitle>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    共 {pagination.total} 条
                  </Badge>
                  <Select
                    value={pagination.pageSize.toString()}
                    onValueChange={(value) => handlePageSizeChange(parseInt(value))}
                  >
                    <SelectTrigger className="w-24 h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[10, 20, 50, 100].map((size) => (
                        <SelectItem key={size} value={size.toString()}>
                          {size} 条/页
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />}
                  onClick={() => getSimulations()}
                >
                  刷新
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading && simulations.length === 0 ? (
              <div className="flex items-center justify-center py-16">
                <Spinner className="w-8 h-8" />
                <span className="ml-3 text-slate-400">加载中...</span>
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={filteredSimulations}
                pageSize={pagination.pageSize}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
