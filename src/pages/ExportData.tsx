import { useState, useEffect } from 'react';
import {
  Download,
  FileJson,
  FileSpreadsheet,
  Atom,
  Waves,
  Filter,
  RefreshCw,
  CheckCircle2,
  Calendar,
  Database,
  ChevronDown,
  ChevronUp,
  FileText,
  Eye,
} from 'lucide-react';
import {
  SIMULATION_STATUS_LABELS,
  SIMULATION_STATUS_COLORS,
  type Simulation,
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
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';

type ExportFormat = 'csv' | 'json' | 'field' | 'particle';

const EXPORT_FORMAT_OPTIONS: { value: ExportFormat; label: string; icon: React.ComponentType<{ className?: string }>; description: string }[] = [
  { value: 'csv', label: 'CSV', icon: FileSpreadsheet, description: '逗号分隔值文件，适合表格分析' },
  { value: 'json', label: 'JSON', icon: FileJson, description: '结构化数据格式，适合程序处理' },
  { value: 'field', label: '全场辐射场', icon: Waves, description: '三维辐射场数据（体积大）' },
  { value: 'particle', label: '粒子数据', icon: Atom, description: '粒子追踪数据（体积大）' },
];

interface ExportFilters {
  minEnergy: string;
  maxEnergy: string;
  minPeriod: string;
  maxPeriod: string;
  minWavelength: string;
  maxWavelength: string;
}

interface ExportHistoryItem {
  id: string;
  simulationId: string;
  simulationName: string;
  format: ExportFormat;
  timestamp: string;
  status: 'completed' | 'processing' | 'failed';
  size?: string;
}

const mockExportHistory: ExportHistoryItem[] = [
  {
    id: 'export-001',
    simulationId: 'sim-001',
    simulationName: '高增益FEL模拟-01',
    format: 'csv',
    timestamp: '2026-06-14 15:30:00',
    status: 'completed',
    size: '2.5 MB',
  },
  {
    id: 'export-002',
    simulationId: 'sim-002',
    simulationName: '参数优化实验-03',
    format: 'json',
    timestamp: '2026-06-14 14:15:00',
    status: 'completed',
    size: '5.2 MB',
  },
];

const DEFAULT_FILTERS: ExportFilters = {
  minEnergy: '',
  maxEnergy: '',
  minPeriod: '',
  maxPeriod: '',
  minWavelength: '',
  maxWavelength: '',
};

export default function ExportData() {
  const {
    simulations,
    getSimulations,
    exportData,
    isLoading,
  } = useSimulationStore();

  const [selectedSimulation, setSelectedSimulation] = useState<string>('');
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('csv');
  const [showFilters, setShowFilters] = useState(true);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [exportHistory, setExportHistory] = useState<ExportHistoryItem[]>(mockExportHistory);
  const [filters, setFilters] = useState<ExportFilters>(DEFAULT_FILTERS);

  useEffect(() => {
    getSimulations({ pageSize: 100 });
  }, [getSimulations]);

  const completedSimulations = simulations.filter(
    (sim) => sim.status === 'completed' || sim.status === 'approved'
  );

  const currentSimulation = simulations.find(
    (sim) => sim.id === selectedSimulation
  );

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const buildFilterParams = () => {
    const params: {
      minEnergy?: number;
      maxEnergy?: number;
      minPeriod?: number;
      maxPeriod?: number;
      minWavelength?: number;
      maxWavelength?: number;
    } = {};

    if (filters.minEnergy) params.minEnergy = parseFloat(filters.minEnergy);
    if (filters.maxEnergy) params.maxEnergy = parseFloat(filters.maxEnergy);
    if (filters.minPeriod) params.minPeriod = parseFloat(filters.minPeriod);
    if (filters.maxPeriod) params.maxPeriod = parseFloat(filters.maxPeriod);
    if (filters.minWavelength) params.minWavelength = parseFloat(filters.minWavelength);
    if (filters.maxWavelength) params.maxWavelength = parseFloat(filters.maxWavelength);

    return Object.keys(params).length > 0 ? params : undefined;
  };

  const handleExport = async () => {
    if (!selectedSimulation) return;
    try {
      const filterParams = buildFilterParams();
      await exportData(selectedSimulation, selectedFormat, filterParams);
      const newExport: ExportHistoryItem = {
        id: `export-${Date.now()}`,
        simulationId: selectedSimulation,
        simulationName: currentSimulation?.name || '模拟任务',
        format: selectedFormat,
        timestamp: new Date().toISOString(),
        status: 'completed',
        size: '1.0 MB',
      };
      setExportHistory([newExport, ...exportHistory]);
      setConfirmDialogOpen(false);
    } catch {
      // error handled in store
    }
  };

  const handleFilterChange = (key: keyof ExportFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const hasFilters = Object.values(filters).some((v) => v !== '');

  const activeFiltersList = () => {
    const items: string[] = [];
    if (filters.minEnergy) items.push(`能量 ≥ ${filters.minEnergy} MeV`);
    if (filters.maxEnergy) items.push(`能量 ≤ ${filters.maxEnergy} MeV`);
    if (filters.minPeriod) items.push(`周期 ≥ ${filters.minPeriod} mm`);
    if (filters.maxPeriod) items.push(`周期 ≤ ${filters.maxPeriod} mm`);
    if (filters.minWavelength) items.push(`波长 ≥ ${filters.minWavelength} nm`);
    if (filters.maxWavelength) items.push(`波长 ≤ ${filters.maxWavelength} nm`);
    return items;
  };

  const getExportPreview = () => {
    if (!currentSimulation) return null;

    const dataPoints = 1000;
    const parameters = [
      { label: '模拟任务', value: currentSimulation.name },
      { label: '任务状态', value: SIMULATION_STATUS_LABELS[currentSimulation.status] },
      { label: '创建时间', value: formatDate(currentSimulation.createdAt) },
      { label: '导出格式', value: EXPORT_FORMAT_OPTIONS.find((f) => f.value === selectedFormat)?.label || '' },
      { label: '数据点数', value: `${dataPoints.toLocaleString()} 条` },
      { label: '预计大小', value: selectedFormat === 'csv' || selectedFormat === 'json' ? '~2-5 MB' : '~50-200 MB' },
    ];

    return parameters;
  };

  const previewData = getExportPreview();
  const selectedFormatOption = EXPORT_FORMAT_OPTIONS.find((f) => f.value === selectedFormat);
  const activeFilterList = hasFilters ? activeFiltersList() : [];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">数据导出</h1>
            <p className="text-slate-400">导出模拟数据进行进一步分析</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-sky-500" />
                  任务选择
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-slate-400 mb-2 block">选择模拟任务</label>
                    <Select
                      value={selectedSimulation}
                      onValueChange={setSelectedSimulation}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="请选择要导出的模拟任务" />
                      </SelectTrigger>
                      <SelectContent>
                        {completedSimulations.length > 0 ? (
                          completedSimulations.map((sim) => (
                            <SelectItem key={sim.id} value={sim.id}>
                              {sim.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="none" disabled>
                            暂无已完成的模拟任务
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {currentSimulation && (
                    <div className="p-4 bg-slate-700/30 rounded-lg">
                      <div className="flex items-center gap-3 mb-3">
                        <span
                          className={`inline-block w-2 h-2 rounded-full ${SIMULATION_STATUS_COLORS[currentSimulation.status]}`}
                        />
                        <span className="text-sm text-slate-300">
                          {SIMULATION_STATUS_LABELS[currentSimulation.status]}
                        </span>
                        <span className="text-sm text-slate-500">·</span>
                        <span className="text-sm text-slate-500">
                          {formatDate(currentSimulation.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400">
                        {currentSimulation.description || '暂无描述'}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-sky-500" />
                  导出格式
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  {EXPORT_FORMAT_OPTIONS.map((format) => {
                    const Icon = format.icon;
                    const isSelected = selectedFormat === format.value;
                    return (
                      <button
                        key={format.value}
                        onClick={() => setSelectedFormat(format.value)}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                          isSelected
                            ? 'border-sky-500 bg-sky-500/10'
                            : 'border-slate-700 hover:border-slate-600 bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            isSelected ? 'bg-sky-500/20' : 'bg-slate-700'
                          }`}>
                            <Icon className={`w-5 h-5 ${isSelected ? 'text-sky-500' : 'text-slate-400'}`} />
                          </div>
                          <span className={`font-medium ${isSelected ? 'text-sky-400' : 'text-slate-200'}`}>
                            {format.label}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="w-5 h-5 text-sky-500 ml-auto" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {format.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="w-full flex items-center justify-between"
                >
                  <CardTitle className="flex items-center gap-2">
                    <Filter className="w-5 h-5 text-sky-500" />
                    筛选条件
                    {hasFilters && (
                      <Badge variant="info" className="ml-2">已设置</Badge>
                    )}
                  </CardTitle>
                  {showFilters ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  )}
                </button>
              </CardHeader>
              {showFilters && (
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <p className="text-sm font-medium text-slate-300 mb-3">电子束参数范围 (MeV)</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs text-slate-500 mb-1 block">能量最小值</label>
                          <Input
                            type="number"
                            step="0.1"
                            value={filters.minEnergy}
                            onChange={(e) => handleFilterChange('minEnergy', e.target.value)}
                            placeholder="最小能量 (MeV)"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-500 mb-1 block">能量最大值</label>
                          <Input
                            type="number"
                            step="0.1"
                            value={filters.maxEnergy}
                            onChange={(e) => handleFilterChange('maxEnergy', e.target.value)}
                            placeholder="最大能量 (MeV)"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-slate-300 mb-3">波荡器周期范围 (mm)</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs text-slate-500 mb-1 block">周期最小值</label>
                          <Input
                            type="number"
                            step="0.1"
                            value={filters.minPeriod}
                            onChange={(e) => handleFilterChange('minPeriod', e.target.value)}
                            placeholder="最小周期 (mm)"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-500 mb-1 block">周期最大值</label>
                          <Input
                            type="number"
                            step="0.1"
                            value={filters.maxPeriod}
                            onChange={(e) => handleFilterChange('maxPeriod', e.target.value)}
                            placeholder="最大周期 (mm)"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-slate-300 mb-3">光波长窗口 (nm)</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs text-slate-500 mb-1 block">最小波长</label>
                          <Input
                            type="number"
                            step="0.01"
                            value={filters.minWavelength}
                            onChange={(e) => handleFilterChange('minWavelength', e.target.value)}
                            placeholder="最小波长 (nm)"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-500 mb-1 block">最大波长</label>
                          <Input
                            type="number"
                            step="0.01"
                            value={filters.maxWavelength}
                            onChange={(e) => handleFilterChange('maxWavelength', e.target.value)}
                            placeholder="最大波长 (nm)"
                          />
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={resetFilters}
                    >
                      重置筛选条件
                    </Button>
                  </div>
                </CardContent>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-sky-500" />
                  导出预览
                </CardTitle>
              </CardHeader>
              <CardContent>
                {previewData ? (
                  <div className="space-y-3">
                    {previewData.map((item, index) => (
                      <div
                        key={index}
                        className="flex justify-between py-2 border-b border-slate-700 last:border-0"
                      >
                        <span className="text-sm text-slate-400">{item.label}</span>
                        <span className="text-sm text-slate-200">{item.value}</span>
                      </div>
                    ))}

                    {activeFilterList.length > 0 && (
                      <div className="pt-3 mt-3 border-t border-slate-700">
                        <p className="text-sm text-sky-400 mb-2 font-medium">已应用筛选条件</p>
                        <div className="space-y-1">
                          {activeFilterList.map((filter, index) => (
                            <p key={index} className="text-xs text-slate-300">
                              • {filter}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    <Database className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">请先选择模拟任务</p>
                  </div>
                )}
              </CardContent>
              <div className="p-4 pt-0">
                <Button
                  variant="primary"
                  className="w-full"
                  leftIcon={<Download className="w-4 h-4" />}
                  onClick={() => setConfirmDialogOpen(true)}
                  disabled={!selectedSimulation || isLoading}
                  isLoading={isLoading}
                >
                  导出数据
                </Button>
              </div>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-sky-500" />
                  导出历史
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {exportHistory.length > 0 ? (
                  <div className="divide-y divide-slate-700">
                    {exportHistory.map((item) => {
                      const FormatIcon = EXPORT_FORMAT_OPTIONS.find(
                        (f) => f.value === item.format
                      )?.icon || FileText;
                      return (
                        <div key={item.id} className="p-4 hover:bg-slate-700/30 transition-colors">
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center flex-shrink-0">
                              <FormatIcon className="w-4 h-4 text-slate-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-200 truncate">
                                {item.simulationName}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs text-slate-500">
                                  {item.format.toUpperCase()}
                                </span>
                                <span className="text-xs text-slate-600">·</span>
                                <span className="text-xs text-slate-500">
                                  {item.size}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                {formatDate(item.timestamp)}
                              </p>
                            </div>
                            <Badge
                              variant={item.status === 'completed' ? 'success' : 'secondary'}
                              className="flex-shrink-0"
                            >
                              {item.status === 'completed' ? '已完成' : '处理中'}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500">
                    <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">暂无导出记录</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Modal open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
          <ModalContent>
            <ModalHeader>
              <ModalTitle className="flex items-center gap-2">
                <Download className="w-5 h-5 text-sky-500" />
                确认导出
              </ModalTitle>
              <ModalDescription>
                即将导出以下数据
              </ModalDescription>
            </ModalHeader>

            <div className="space-y-4">
              {currentSimulation && selectedFormatOption && (
                <div className="p-4 bg-slate-700/30 rounded-lg">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-sky-500/20 flex items-center justify-center">
                      <selectedFormatOption.icon className="w-5 h-5 text-sky-500" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-200">{currentSimulation.name}</p>
                      <p className="text-sm text-slate-400">{selectedFormatOption.label} 格式</p>
                    </div>
                  </div>
                </div>
              )}

              {activeFilterList.length > 0 && (
                <div className="p-4 bg-sky-500/10 border border-sky-500/30 rounded-lg">
                  <p className="text-sm text-sky-400 mb-2 font-medium">已应用筛选条件</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {activeFilterList.map((filter, index) => (
                      <div key={index} className="text-slate-300">
                        {filter}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <ModalFooter>
              <Button
                variant="outline"
                onClick={() => setConfirmDialogOpen(false)}
              >
                取消
              </Button>
              <Button
                variant="primary"
                onClick={handleExport}
                isLoading={isLoading}
                leftIcon={<Download className="w-4 h-4" />}
              >
                确认导出
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </div>
    </div>
  );
}
