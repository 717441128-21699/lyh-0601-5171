import { create } from 'zustand';
import type {
  Simulation,
  SimulationResult,
  Alert,
  Approval,
  Recommendation,
  CreateSimulationRequest,
  ThresholdConfig,
  DailyStatistics,
  SimulationStreamData,
  AdjustmentLog,
} from '../../shared/index.js';
import {
  simulationAPI,
  createWebSocketConnection,
  WebSocketMessage,
  OverviewData,
  SimulationDetail,
  PaginatedResponse,
} from '../services/api.js';

interface SimulationState {
  simulations: Simulation[];
  currentSimulation: Simulation | null;
  currentResult: SimulationResult | null;
  currentAlerts: Alert[];
  currentAdjustmentLogs: AdjustmentLog[];
  currentApprovals: Approval[];
  alerts: Alert[];
  recommendations: Recommendation[];
  pendingApprovals: Simulation[];
  overview: OverviewData | null;
  trends: DailyStatistics[];
  spectrumComparison: any[];
  thresholdConfig: ThresholdConfig | null;
  suspendedConfigs: string[];
  streamData: SimulationStreamData | null;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  wsConnection: WebSocket | null;

  createSimulation: (data: CreateSimulationRequest) => Promise<Simulation>;
  getSimulations: (params?: {
    page?: number;
    pageSize?: number;
    status?: string;
    priority?: string;
    search?: string;
  }) => Promise<void>;
  getSimulation: (id: string) => Promise<SimulationDetail>;
  getSimulationResult: (id: string) => Promise<void>;
  retrySimulation: (id: string) => Promise<void>;
  approveBeamQuality: (id: string, approved: boolean, comments?: string) => Promise<void>;
  approveRadiationPerformance: (id: string, approved: boolean, comments?: string) => Promise<void>;
  getPendingApprovals: () => Promise<void>;
  adjustAndRestart: (id: string, parameterName: string, newValue: number, reason: string) => Promise<void>;
  getAlerts: (simulationId?: string) => Promise<void>;
  reviewAlert: (id: string, status: 'reviewed' | 'resolved', comment?: string) => Promise<void>;
  getRecommendations: (simulationId?: string) => Promise<void>;
  applyRecommendation: (id: string) => Promise<void>;
  exportData: (id: string, format: 'csv' | 'json' | 'field' | 'particle', filters?: {
    minEnergy?: number;
    maxEnergy?: number;
    minPeriod?: number;
    maxPeriod?: number;
    minWavelength?: number;
    maxWavelength?: number;
  }) => Promise<void>;
  downloadReport: (id: string) => Promise<void>;
  getOverview: () => Promise<void>;
  getTrends: (days?: number) => Promise<void>;
  getSpectrumComparison: () => Promise<void>;
  getThresholdConfig: () => Promise<void>;
  updateThresholdConfig: (config: Partial<ThresholdConfig>) => Promise<void>;
  getSuspendedConfigs: () => Promise<void>;
  resumeConfig: (configKey: string) => Promise<void>;
  connectWebSocket: (simulationId?: string) => void;
  disconnectWebSocket: () => void;
  setCurrentSimulation: (simulation: Simulation | null) => void;
  clearError: () => void;
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  simulations: [],
  currentSimulation: null,
  currentResult: null,
  currentAlerts: [],
  currentAdjustmentLogs: [],
  currentApprovals: [],
  alerts: [],
  recommendations: [],
  pendingApprovals: [],
  overview: null,
  trends: [],
  spectrumComparison: [],
  thresholdConfig: null,
  suspendedConfigs: [],
  streamData: null,
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  },
  wsConnection: null,

  createSimulation: async (data: CreateSimulationRequest) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.createSimulation(data);
      const simulation = response.data.data!;
      set({ isLoading: false });
      return simulation;
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '创建模拟任务失败',
        isLoading: false,
      });
      throw error;
    }
  },

  getSimulations: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getSimulations(params);
      const data = response.data.data as PaginatedResponse<Simulation>;
      set({
        simulations: data.items,
        pagination: {
          page: data.page,
          pageSize: data.pageSize,
          total: data.total,
          totalPages: data.totalPages,
        },
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取模拟任务列表失败',
        isLoading: false,
      });
    }
  },

  getSimulation: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getSimulation(id);
      const data = response.data.data!;
      set({
        currentSimulation: data.simulation,
        currentResult: data.result || null,
        currentAlerts: data.alerts,
        currentAdjustmentLogs: data.adjustmentLogs,
        currentApprovals: data.approvals,
        isLoading: false,
      });
      return data;
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取模拟任务详情失败',
        isLoading: false,
      });
      throw error;
    }
  },

  getSimulationResult: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getSimulationResult(id);
      set({
        currentResult: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取模拟结果失败',
        isLoading: false,
      });
    }
  },

  retrySimulation: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.retrySimulation(id);
      const updatedSimulations = get().simulations.map((s) =>
        s.id === id ? response.data.data! : s
      );
      set({
        simulations: updatedSimulations,
        currentSimulation: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '重试失败',
        isLoading: false,
      });
      throw error;
    }
  },

  approveBeamQuality: async (id: string, approved: boolean, comments?: string) => {
    set({ isLoading: true, error: null });
    try {
      await simulationAPI.approveBeamQuality(id, approved, comments);
      set({ isLoading: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '审批失败',
        isLoading: false,
      });
      throw error;
    }
  },

  approveRadiationPerformance: async (id: string, approved: boolean, comments?: string) => {
    set({ isLoading: true, error: null });
    try {
      await simulationAPI.approveRadiationPerformance(id, approved, comments);
      set({ isLoading: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '审批失败',
        isLoading: false,
      });
      throw error;
    }
  },

  getPendingApprovals: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getPendingApprovals();
      set({
        pendingApprovals: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取待审批列表失败',
        isLoading: false,
      });
    }
  },

  adjustAndRestart: async (id: string, parameterName: string, newValue: number, reason: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.adjustAndRestart(id, parameterName, newValue, reason);
      set({
        currentSimulation: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '调整失败',
        isLoading: false,
      });
      throw error;
    }
  },

  getAlerts: async (simulationId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getAlerts(simulationId);
      if (simulationId) {
        set({ currentAlerts: response.data.data!, isLoading: false });
      } else {
        set({ alerts: response.data.data!, isLoading: false });
      }
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取预警列表失败',
        isLoading: false,
      });
    }
  },

  reviewAlert: async (id: string, status: 'reviewed' | 'resolved', comment?: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.reviewAlert(id, status, comment);
      const updatedAlerts = get().alerts.map((a) =>
        a.id === id ? response.data.data! : a
      );
      const updatedCurrentAlerts = get().currentAlerts.map((a) =>
        a.id === id ? response.data.data! : a
      );
      set({
        alerts: updatedAlerts,
        currentAlerts: updatedCurrentAlerts,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '复核失败',
        isLoading: false,
      });
      throw error;
    }
  },

  getRecommendations: async (simulationId?: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getRecommendations(simulationId);
      set({
        recommendations: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取推荐方案失败',
        isLoading: false,
      });
    }
  },

  applyRecommendation: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await simulationAPI.applyRecommendation(id);
      set({ isLoading: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '应用失败',
        isLoading: false,
      });
      throw error;
    }
  },

  exportData: async (id: string, format: 'csv' | 'json' | 'field' | 'particle', filters?) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.exportData(id, format, filters);
      const blob = new Blob([response.data], {
        type: format === 'json' ? 'application/json' : 'text/csv',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = `simulation_${id}_${format}.${format === 'json' ? 'json' : 'csv'}`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      set({ isLoading: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '导出失败',
        isLoading: false,
      });
      throw error;
    }
  },

  downloadReport: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.downloadReport(id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FEL_Report_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      set({ isLoading: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '生成报告失败',
        isLoading: false,
      });
      throw error;
    }
  },

  getOverview: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getOverview();
      set({
        overview: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取概览数据失败',
        isLoading: false,
      });
    }
  },

  getTrends: async (days?: number) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getTrends(days);
      set({
        trends: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取趋势数据失败',
        isLoading: false,
      });
    }
  },

  getSpectrumComparison: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getSpectrumComparison();
      set({
        spectrumComparison: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取能谱对比数据失败',
        isLoading: false,
      });
    }
  },

  getThresholdConfig: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getThresholdConfig();
      set({
        thresholdConfig: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取阈值配置失败',
        isLoading: false,
      });
    }
  },

  updateThresholdConfig: async (config: Partial<ThresholdConfig>) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.updateThresholdConfig(config);
      set({
        thresholdConfig: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '更新阈值配置失败',
        isLoading: false,
      });
      throw error;
    }
  },

  getSuspendedConfigs: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.getSuspendedConfigs();
      set({
        suspendedConfigs: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '获取暂停配置列表失败',
        isLoading: false,
      });
    }
  },

  resumeConfig: async (configKey: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await simulationAPI.resumeConfig(configKey);
      set({
        suspendedConfigs: response.data.data!,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || '恢复配置失败',
        isLoading: false,
      });
      throw error;
    }
  },

  connectWebSocket: (simulationId?: string) => {
    const existingConnection = get().wsConnection;
    if (existingConnection) {
      existingConnection.close();
    }

    const ws = createWebSocketConnection(simulationId);

    ws.onopen = () => {
      console.log('WebSocket连接已建立');
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        if (message.type === 'simulation_update') {
          set({ streamData: message.data });

          const currentSim = get().currentSimulation;
          if (currentSim && currentSim.id === message.data.simulationId) {
            set({
              currentSimulation: {
                ...currentSim,
                status: message.data.status,
                progress: message.data.progress,
                currentStep: message.data.currentStep,
              },
            });
          }
        } else if (message.type === 'alert') {
          const alerts = get().alerts;
          set({ alerts: [message.data, ...alerts] });
        }
      } catch (error) {
        console.error('WebSocket消息解析错误:', error);
      }
    };

    ws.onclose = () => {
      console.log('WebSocket连接已关闭');
    };

    ws.onerror = (error) => {
      console.error('WebSocket错误:', error);
    };

    set({ wsConnection: ws });
  },

  disconnectWebSocket: () => {
    const ws = get().wsConnection;
    if (ws) {
      ws.close();
      set({ wsConnection: null });
    }
  },

  setCurrentSimulation: (simulation: Simulation | null) => {
    set({ currentSimulation: simulation });
  },

  clearError: () => {
    set({ error: null });
  },
}));

export default useSimulationStore;
