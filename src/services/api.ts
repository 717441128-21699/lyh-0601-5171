import axios from 'axios';
import type {
  User,
  Simulation,
  SimulationResult,
  Alert,
  Approval,
  Recommendation,
  LoginRequest,
  LoginResponse,
  CreateSimulationRequest,
  ThresholdConfig,
  DailyStatistics,
  SimulationStreamData,
  AdjustmentLog,
} from '../../shared/index.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SimulationDetail {
  simulation: Simulation;
  result?: SimulationResult;
  alerts: Alert[];
  adjustmentLogs: AdjustmentLog[];
  approvals: Approval[];
}

export interface OverviewData {
  totalSimulations: number;
  runningSimulations: number;
  completedToday: number;
  successRate: number;
  avgGainLength: number;
  totalAlerts: number;
  pendingApprovals: number;
  activeUsers: number;
}

export const authAPI = {
  login: (data: LoginRequest) =>
    api.post<ApiResponse<LoginResponse>>('/auth/login', data),

  getCurrentUser: () =>
    api.get<ApiResponse<User>>('/auth/me'),

  getUsers: () =>
    api.get<ApiResponse<User[]>>('/auth/users'),

  createUser: (data: Partial<User> & { password: string }) =>
    api.post<ApiResponse<User>>('/auth/users', data),

  updateUser: (id: string, data: Partial<User>) =>
    api.put<ApiResponse<User>>(`/auth/users/${id}`, data),

  toggleUserActive: (id: string, active: boolean) =>
    api.post<ApiResponse<void>>(`/auth/users/${id}/toggle`, { active }),
};

export const simulationAPI = {
  createSimulation: (data: CreateSimulationRequest) =>
    api.post<ApiResponse<Simulation>>('/simulations', data),

  getSimulations: (params?: {
    page?: number;
    pageSize?: number;
    status?: string;
    priority?: string;
    search?: string;
  }) =>
    api.get<ApiResponse<PaginatedResponse<Simulation>>>('/simulations', { params }),

  getSimulation: (id: string) =>
    api.get<ApiResponse<SimulationDetail>>(`/simulations/${id}`),

  getSimulationResult: (id: string) =>
    api.get<ApiResponse<SimulationResult>>(`/simulations/${id}/result`),

  retrySimulation: (id: string) =>
    api.post<ApiResponse<Simulation>>(`/simulations/${id}/retry`),

  approveBeamQuality: (id: string, approved: boolean, comments?: string) =>
    api.post<ApiResponse<Approval>>(`/simulations/${id}/approve-beam`, { approved, comments }),

  approveRadiationPerformance: (id: string, approved: boolean, comments?: string) =>
    api.post<ApiResponse<Approval>>(`/simulations/${id}/approve-radiation`, { approved, comments }),

  getPendingApprovals: () =>
    api.get<ApiResponse<Simulation[]>>('/simulations/pending-approvals'),

  adjustAndRestart: (id: string, parameterName: string, newValue: number, reason: string) =>
    api.post<ApiResponse<Simulation>>(`/simulations/${id}/adjust`, { parameterName, newValue, reason }),

  getAlerts: (simulationId?: string) =>
    api.get<ApiResponse<Alert[]>>('/simulations/alerts', { params: { simulationId } }),

  reviewAlert: (id: string, status: 'reviewed' | 'resolved', comment?: string) =>
    api.post<ApiResponse<Alert>>(`/simulations/alerts/${id}/review`, { status, comment }),

  getRecommendations: (simulationId?: string) =>
    api.get<ApiResponse<Recommendation[]>>('/simulations/recommendations', { params: { simulationId } }),

  applyRecommendation: (id: string) =>
    api.post<ApiResponse<Recommendation>>(`/simulations/recommendations/${id}/apply`),

  exportData: (id: string, format: 'csv' | 'json' | 'field' | 'particle', filters?: {
    minEnergy?: number;
    maxEnergy?: number;
    minPeriod?: number;
    maxPeriod?: number;
    minWavelength?: number;
    maxWavelength?: number;
  }) =>
    api.get(`/simulations/${id}/export`, { params: { format, ...filters }, responseType: 'blob' }),

  downloadReport: (id: string) =>
    api.get(`/simulations/${id}/report`, { responseType: 'blob' }),

  getOverview: () =>
    api.get<ApiResponse<OverviewData>>('/simulations/overview'),

  getTrends: (days?: number) =>
    api.get<ApiResponse<DailyStatistics[]>>('/simulations/trends', { params: { days } }),

  getSpectrumComparison: () =>
    api.get<ApiResponse<any[]>>('/simulations/spectrum-comparison'),

  getThresholdConfig: () =>
    api.get<ApiResponse<ThresholdConfig>>('/simulations/threshold-config'),

  updateThresholdConfig: (config: Partial<ThresholdConfig>) =>
    api.put<ApiResponse<ThresholdConfig>>('/simulations/threshold-config', config),

  getSuspendedConfigs: () =>
    api.get<ApiResponse<string[]>>('/simulations/suspended-configs'),

  resumeConfig: (configKey: string) =>
    api.post<ApiResponse<string[]>>('/simulations/suspended-configs/resume', { configKey }),
};

export const createWebSocketConnection = (simulationId?: string) => {
  const token = localStorage.getItem('token');
  const wsUrl = `${import.meta.env.VITE_WS_URL || 'ws://localhost:3001'}/ws?token=${token}${simulationId ? `&simulationId=${simulationId}` : ''}`;
  return new WebSocket(wsUrl);
};

export type WebSocketMessage =
  | { type: 'connected'; message: string }
  | { type: 'simulation_update'; data: SimulationStreamData }
  | { type: 'alert'; data: Alert }
  | { type: 'error'; message: string };

export default api;
