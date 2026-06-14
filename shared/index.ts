export interface ElectronBeamParams {
  energy: number;
  energySpread: number;
  emittanceX: number;
  emittanceY: number;
  bunchLength: number;
  peakCurrent: number;
  charge: number;
  compressionFactor?: number;
  chirp?: number;
}

export interface UndulatorParams {
  periodLength: number;
  peakField: number;
  segments: number;
  segmentLength: number;
  gap: number;
  taperCurve?: number[];
  polarization: 'linear' | 'circular' | 'elliptical';
}

export interface AdvancedParams {
  gridSizeX: number;
  gridSizeY: number;
  gridSizeZ: number;
  timeSteps: number;
  particleCount: number;
  radiationWavelength: number;
}

export type SimulationStatus =
  | 'pending_validation'
  | 'parsing_params'
  | 'beam_transport'
  | 'radiation_generation'
  | 'saturation_evaluation'
  | 'completed'
  | 'awaiting_beam_approval'
  | 'awaiting_radiation_approval'
  | 'approved'
  | 'error'
  | 'rolled_back';

export type UserRole =
  | 'accelerator_physicist'
  | 'fel_physicist'
  | 'experiment_lead'
  | 'chief_scientist'
  | 'admin';

export type AlertType = 'gain_oscillation' | 'energy_spread' | 'other';
export type AlertSeverity = 'warning' | 'critical';
export type AlertStatus = 'pending' | 'reviewed' | 'resolved';
export type ApprovalType = 'beam_quality' | 'radiation_performance';
export type RecommendationType = 'undulator_taper' | 'electron_chirp';
export type Priority = 'low' | 'medium' | 'high';
export type ReviewStatus = 'approved' | 'rejected' | 'pending';

export interface DataPoint {
  x: number;
  y: number;
  z?: number;
}

export interface PhaseSpacePoint {
  z: number;
  energy: number;
  weight: number;
}

export interface RadiationFieldPoint {
  x: number;
  y: number;
  z: number;
  amplitude: number;
  phase: number;
}

export interface Simulation {
  id: string;
  name: string;
  description?: string;
  status: SimulationStatus;
  electronBeamParams: ElectronBeamParams;
  undulatorParams: UndulatorParams;
  advancedParams: AdvancedParams;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;
  priority: Priority;
  progress: number;
  currentStep?: string;
  errorMessage?: string;
}

export interface SimulationResult {
  id: string;
  simulationId: string;
  saturationPower: number;
  saturationLength: number;
  gainLength: number;
  peakWavelength: number;
  bandwidth: number;
  finalEnergySpread: number;
  efficiency: number;
  brightness: number;
  pulseDuration: number;
  powerTimeSeries: DataPoint[];
  spectrumData: DataPoint[];
  phaseSpaceData: PhaseSpacePoint[];
  radiationFieldData: RadiationFieldPoint[];
  createdAt: string;
}

export interface Alert {
  id: string;
  simulationId: string;
  timestamp: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  data: {
    gainOscillation?: number;
    energySpread?: number;
    threshold?: number;
  };
  status: AlertStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewComment?: string;
}

export interface AdjustmentLog {
  id: string;
  simulationId: string;
  timestamp: string;
  adjustedBy: string;
  parameterName: string;
  oldValue: number;
  newValue: number;
  reason: string;
  reviewStatus: ReviewStatus;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface Approval {
  id: string;
  simulationId: string;
  type: ApprovalType;
  approverId: string;
  approverName: string;
  status: 'approved' | 'rejected';
  comments?: string;
  createdAt: string;
}

export interface Recommendation {
  id: string;
  simulationId?: string;
  type: RecommendationType;
  name: string;
  description: string;
  parameters: Record<string, number>;
  predictedPerformance: {
    saturationPower: number;
    efficiency: number;
    confidence: number;
  };
  historicalSuccessRate: number;
  createdAt: string;
  applied: boolean;
  appliedAt?: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface ThresholdConfig {
  maxGainOscillation: number;
  maxEnergySpread: number;
  maxPowerDeviation: number;
  consecutiveSimulationsForDeviation: number;
  autoAdjustEnabled: boolean;
}

export interface DailyStatistics {
  date: string;
  totalSimulations: number;
  completedSimulations: number;
  completionRate: number;
  avgGainLength: number;
  optimizationConvergences: number;
  alertsCount: number;
  powerDeviationData?: number[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: Omit<User, 'passwordHash'>;
}

export interface CreateSimulationRequest {
  name: string;
  description?: string;
  electronBeamParams: ElectronBeamParams;
  undulatorParams: UndulatorParams;
  advancedParams: AdvancedParams;
  priority?: Priority;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface SimulationStreamData {
  simulationId: string;
  timestamp: string;
  progress: number;
  status: SimulationStatus;
  currentStep: string;
  power?: number;
  gain?: number;
  energySpread?: number;
  bandwidth?: number;
  message?: string;
}

export const SIMULATION_STATUS_LABELS: Record<SimulationStatus, string> = {
  pending_validation: '待校验',
  parsing_params: '参数解析',
  beam_transport: '束流传输',
  radiation_generation: '辐射产生',
  saturation_evaluation: '饱和评估',
  completed: '已完成',
  awaiting_beam_approval: '等待束流验证',
  awaiting_radiation_approval: '等待辐射确认',
  approved: '已审批通过',
  error: '错误',
  rolled_back: '异常回退',
};

export const SIMULATION_STATUS_COLORS: Record<SimulationStatus, string> = {
  pending_validation: 'bg-gray-500',
  parsing_params: 'bg-blue-500',
  beam_transport: 'bg-cyan-500',
  radiation_generation: 'bg-purple-500',
  saturation_evaluation: 'bg-yellow-500',
  completed: 'bg-green-500',
  awaiting_beam_approval: 'bg-orange-500',
  awaiting_radiation_approval: 'bg-orange-500',
  approved: 'bg-emerald-500',
  error: 'bg-red-500',
  rolled_back: 'bg-red-600',
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  accelerator_physicist: '加速器物理学家',
  fel_physicist: 'FEL物理学家',
  experiment_lead: '实验负责人',
  chief_scientist: '首席科学家',
  admin: '系统管理员',
};

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  gain_oscillation: '增益震荡',
  energy_spread: '能量散度',
  other: '其他',
};

export const ALERT_SEVERITY_LABELS: Record<AlertSeverity, string> = {
  warning: '警告',
  critical: '严重',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: '低',
  medium: '中',
  high: '高',
};
