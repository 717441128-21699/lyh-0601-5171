## 1. 架构设计

本平台采用前后端分离的全栈架构，前端基于React 18构建交互式用户界面，后端基于Express 4提供RESTful API服务，使用SQLite作为本地数据库存储模拟任务和结果数据。系统集成三维FEL物理模拟引擎、智能推荐算法和工作流审批引擎，实现从参数输入到结果输出的全流程自动化。

```mermaid
graph TD
    subgraph "前端层 (Frontend)"
        A["React 18 + TypeScript"]
        B["状态管理 (Zustand)"]
        C["路由管理 (React Router)"]
        D["UI组件库 (TailwindCSS + Radix)"]
        E["数据可视化 (ECharts + D3.js)"]
        F["实时通信 (WebSocket)"]
    end

    subgraph "后端层 (Backend)"
        G["Express 4 + TypeScript"]
        H["API路由层"]
        I["服务层"]
        J["模拟引擎层"]
        K["推荐引擎层"]
        L["工作流引擎"]
        M["任务调度器"]
    end

    subgraph "数据层 (Data)"
        N["SQLite 数据库"]
        O["文件存储 (模拟结果/报告)"]
        P["缓存层 (Node-cache)"]
    end

    subgraph "外部服务"
        Q["PDF生成服务 (pdf-lib)"]
        R["通知服务"]
    end

    A --> B
    A --> C
    A --> D
    A --> E
    A --> F

    F <-->|WebSocket实时数据| M
    A <-->|RESTful API| H

    H --> I
    I --> J
    I --> K
    I --> L
    I --> M

    J --> N
    J --> O
    K --> N
    L --> N
    M --> P

    I --> Q
    I --> R
```

## 2. 技术描述

### 2.1 前端技术栈
- **框架**：React 18 + TypeScript 5.x
- **构建工具**：Vite 5.x
- **状态管理**：Zustand 4.x（轻量级状态管理）
- **路由管理**：React Router DOM 6.x
- **样式方案**：TailwindCSS 3.x + CSS Variables
- **UI组件**：Radix UI（无障碍组件）+ lucide-react（图标）
- **数据可视化**：ECharts 5.x（主图表库）+ D3.js（复杂可视化）
- **HTTP客户端**：Axios（REST API）+ ReconnectingWebSocket（实时通信）
- **表格组件**：@tanstack/react-table
- **表单处理**：React Hook Form + Zod（校验）

### 2.2 后端技术栈
- **框架**：Express 4.x + TypeScript 5.x
- **运行时**：Node.js 20.x
- **数据库**：SQLite 3.x + better-sqlite3（同步高性能驱动）
- **ORM/查询构建**：Knex.js
- **API文档**：Swagger UI + OpenAPI 3.0
- **认证授权**：JWT + bcrypt
- **任务队列**：BullMQ（基于Redis，可选）或 内存队列
- **缓存**：node-cache
- **PDF生成**：pdf-lib
- **数学计算**：math.js
- **日志**：Winston

### 2.3 数据库
- **主数据库**：SQLite（轻量级、零配置、适合单机部署）
- **数据库文件**：`./data/fel-simulation.db`
- **迁移管理**：Knex.js migrations
- **种子数据**：内置演示用户和模拟测试数据

## 3. 路由定义

### 3.1 前端路由
| 路由路径 | 页面名称 | 权限要求 |
|----------|----------|----------|
| /login | 登录页 | 公开 |
| /dashboard | 首页/仪表盘 | 已登录用户 |
| /simulations | 任务列表页 | 已登录用户 |
| /simulations/create | 创建任务页 | 加速器物理学家及以上 |
| /simulations/:id | 任务详情页 | 已登录用户 |
| /simulations/:id/monitor | 实时监控页 | 已登录用户 |
| /simulations/:id/results | 结果分析页 | 已登录用户 |
| /simulations/:id/report | 报告预览页 | 已登录用户 |
| /approval | 审批工作台 | 相关审批角色 |
| /recommendations | 智能推荐页 | FEL物理学家及以上 |
| /dashboard/overview | 综合看板 | 首席科学家及以上 |
| /settings | 系统设置页 | 系统管理员 |
| /settings/users | 用户管理 | 系统管理员 |
| /settings/thresholds | 阈值配置 | 系统管理员 |

### 3.2 API路由
| HTTP方法 | API路径 | 功能描述 | 权限 |
|----------|---------|----------|------|
| POST | /api/auth/login | 用户登录 | 公开 |
| POST | /api/auth/refresh | 刷新Token | 已登录 |
| GET | /api/simulations | 获取模拟任务列表 | 已登录 |
| POST | /api/simulations | 创建模拟任务 | 加速器物理学家 |
| GET | /api/simulations/:id | 获取任务详情 | 已登录 |
| GET | /api/simulations/:id/stream | 实时监控数据流 | 已登录 |
| GET | /api/simulations/:id/results | 获取模拟结果 | 已登录 |
| POST | /api/simulations/:id/retry | 重试模拟任务 | FEL物理学家 |
| POST | /api/simulations/:id/approve-beam | 束流品质验证 | 加速器物理学家 |
| POST | /api/simulations/:id/approve-radiation | 辐射性能确认 | 实验负责人 |
| GET | /api/simulations/:id/report | 下载PDF报告 | 已登录 |
| GET | /api/simulations/:id/export | 导出数据 | 已登录 |
| POST | /api/alerts/:id/review | 复核预警信息 | FEL物理学家 |
| GET | /api/alerts | 获取预警列表 | 已登录 |
| GET | /api/recommendations | 获取参数推荐 | FEL物理学家 |
| POST | /api/recommendations/:id/apply | 应用推荐方案 | FEL物理学家 |
| GET | /api/statistics/daily | 获取每日统计 | 首席科学家 |
| GET | /api/statistics/trends | 获取趋势数据 | 首席科学家 |
| GET | /api/users | 获取用户列表 | 系统管理员 |
| POST | /api/users | 创建用户 | 系统管理员 |
| PUT | /api/users/:id | 更新用户 | 系统管理员 |
| GET | /api/settings/thresholds | 获取阈值配置 | 系统管理员 |
| PUT | /api/settings/thresholds | 更新阈值配置 | 系统管理员 |

## 4. API类型定义

### 4.1 核心数据类型

```typescript
// 电子束参数
interface ElectronBeamParams {
  energy: number;              // 电子束能量 (MeV)
  energySpread: number;        // 初始能量散度 (%)
  emittanceX: number;          // 水平发射度 (mm·mrad)
  emittanceY: number;          // 垂直发射度 (mm·mrad)
  bunchLength: number;         // 束团长度 (μm)
  peakCurrent: number;         // 峰值电流 (kA)
  charge: number;              // 束团电荷量 (nC)
  compressionFactor?: number;  // 压缩因子
  chirp?: number;              // 啁啾参数
}

// 波荡器参数
interface UndulatorParams {
  periodLength: number;        // 周期长度 (mm)
  peakField: number;           // 峰值磁场强度 (T)
  segments: number;            // 分段数
  segmentLength: number;       // 每段长度 (m)
  gap: number;                 // 磁隙 (mm)
  taperCurve?: number[];       // 锥度曲线
  polarization: 'linear' | 'circular' | 'elliptical';
}

// 模拟高级参数
interface AdvancedParams {
  gridSizeX: number;           // X方向网格数
  gridSizeY: number;           // Y方向网格数
  gridSizeZ: number;           // Z方向网格数
  timeSteps: number;           // 时间步数
  particleCount: number;       // 宏粒子数
  radiationWavelength: number; // 辐射波长 (nm)
}

// 模拟任务状态
type SimulationStatus = 
  | 'pending_validation'      // 待校验
  | 'parsing_params'          // 参数解析
  | 'beam_transport'          // 束流传输
  | 'radiation_generation'    // 辐射产生
  | 'saturation_evaluation'   // 饱和评估
  | 'completed'               // 完成
  | 'awaiting_beam_approval'  // 等待束流验证
  | 'awaiting_radiation_approval' // 等待辐射确认
  | 'approved'                // 已审批通过
  | 'error'                   // 错误
  | 'rolled_back';            // 异常回退

// 模拟任务
interface Simulation {
  id: string;
  name: string;
  description?: string;
  status: SimulationStatus;
  electronBeamParams: ElectronBeamParams;
  undulatorParams: UndulatorParams;
  advancedParams: AdvancedParams;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  priority: 'low' | 'medium' | 'high';
  progress: number;           // 0-100
  currentStep?: string;
  errorMessage?: string;
  adjustmentLogs: AdjustmentLog[];
  alerts: Alert[];
}

// 调整日志
interface AdjustmentLog {
  id: string;
  simulationId: string;
  timestamp: Date;
  adjustedBy: string;
  parameterName: string;
  oldValue: number;
  newValue: number;
  reason: string;
  reviewStatus: 'approved' | 'rejected' | 'pending';
  reviewedBy?: string;
  reviewedAt?: Date;
}

// 预警信息
interface Alert {
  id: string;
  simulationId: string;
  timestamp: Date;
  type: 'gain_oscillation' | 'energy_spread' | 'other';
  severity: 'warning' | 'critical';
  message: string;
  data: {
    gainOscillation?: number;
    energySpread?: number;
    threshold?: number;
  };
  status: 'pending' | 'reviewed' | 'resolved';
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewComment?: string;
}

// 模拟结果
interface SimulationResult {
  id: string;
  simulationId: string;
  saturationPower: number;       // 饱和功率 (GW)
  saturationLength: number;      // 饱和长度 (m)
  gainLength: number;            // 增益长度 (m)
  peakWavelength: number;        // 峰值波长 (nm)
  bandwidth: number;             // 频谱带宽 (%)
  finalEnergySpread: number;     // 最终能量散度 (%)
  efficiency: number;            // 辐射效率 (%)
  brightness: number;            // 峰值亮度
  pulseDuration: number;         // 脉冲时长 (fs)
  powerTimeSeries: DataPoint[];  // 功率时域序列
  spectrumData: DataPoint[];     // 频谱数据
  phaseSpaceData: PhaseSpacePoint[]; // 相空间数据
  radiationFieldData: RadiationFieldPoint[]; // 辐射场数据
  createdAt: Date;
}

// 数据点
interface DataPoint {
  x: number;
  y: number;
  z?: number;
}

// 相空间点
interface PhaseSpacePoint {
  z: number;        // 纵向位置 (m)
  energy: number;   // 能量 (MeV)
  weight: number;   // 粒子权重
}

// 辐射场点
interface RadiationFieldPoint {
  x: number;
  y: number;
  z: number;
  amplitude: number;
  phase: number;
}

// 审批记录
interface Approval {
  id: string;
  simulationId: string;
  type: 'beam_quality' | 'radiation_performance';
  approverId: string;
  approverName: string;
  status: 'approved' | 'rejected';
  comments?: string;
  createdAt: Date;
}

// 推荐方案
interface Recommendation {
  id: string;
  simulationId?: string;
  type: 'undulator_taper' | 'electron_chirp';
  name: string;
  description: string;
  parameters: Record<string, number>;
  predictedPerformance: {
    saturationPower: number;
    efficiency: number;
    confidence: number;
  };
  historicalSuccessRate: number;
  createdAt: Date;
  applied: boolean;
  appliedAt?: Date;
}

// 用户
interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: 'accelerator_physicist' | 'fel_physicist' | 'experiment_lead' | 'chief_scientist' | 'admin';
  active: boolean;
  createdAt: Date;
  lastLogin?: Date;
}

// 系统阈值配置
interface ThresholdConfig {
  maxGainOscillation: number;    // 最大增益震荡 (%)
  maxEnergySpread: number;       // 最大能量散度 (%)
  maxPowerDeviation: number;     // 最大功率偏差 (%)
  consecutiveSimulationsForDeviation: number;
  autoAdjustEnabled: boolean;
}
```

## 5. 服务器架构

```mermaid
graph TD
    subgraph "客户端"
        A["Web浏览器"]
    end

    subgraph "HTTP服务器 (Express)"
        B["认证中间件"]
        C["API路由层"]
        D["静态文件服务"]
        E["WebSocket服务"]
    end

    subgraph "控制器层 (Controllers)"
        F["AuthController"]
        G["SimulationController"]
        H["AlertController"]
        I["ApprovalController"]
        J["RecommendationController"]
        K["StatisticsController"]
        L["UserController"]
        M["SettingsController"]
    end

    subgraph "服务层 (Services)"
        N["AuthService"]
        O["SimulationService"]
        P["MonitoringService"]
        Q["AlertService"]
        R["ApprovalService"]
        S["RecommendationService"]
        T["StatisticsService"]
        U["ReportService"]
        V["NotificationService"]
    end

    subgraph "引擎层 (Engines)"
        W["FEL模拟引擎"]
        X["智能推荐引擎"]
        Y["工作流引擎"]
        Z["任务调度器"]
    end

    subgraph "数据层"
        AA["数据库访问层 (DAO)"]
        AB["SQLite数据库"]
        AC["文件存储"]
        AD["缓存层"]
    end

    A -->|HTTP/WS| B
    A -->|HTTP| D
    B --> C
    C --> F
    C --> G
    C --> H
    C --> I
    C --> J
    C --> K
    C --> L
    C --> M
    C <-->|实时数据| E

    F --> N
    G --> O
    G --> P
    H --> Q
    I --> R
    J --> S
    K --> T
    L --> N
    M --> N

    O --> W
    O --> U
    O --> V
    P --> Z
    Q --> V
    R --> V
    S --> X
    S --> V
    T --> AA
    U --> AC

    W --> AA
    W --> AC
    X --> AA
    Y --> AA
    Z --> W
    Z --> Y

    AA --> AB
    AA --> AD
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    USERS ||--o{ SIMULATIONS : creates
    USERS ||--o{ APPROVALS : performs
    USERS ||--o{ ADJUSTMENT_LOGS : makes
    USERS ||--o{ ALERTS : reviews
    SIMULATIONS ||--o{ SIMULATION_RESULTS : produces
    SIMULATIONS ||--o{ ALERTS : triggers
    SIMULATIONS ||--o{ ADJUSTMENT_LOGS : has
    SIMULATIONS ||--o{ APPROVALS : requires
    SIMULATIONS }o--o{ RECOMMENDATIONS : references

    USERS {
        string id PK
        string username
        string name
        string email
        string password_hash
        string role
        boolean active
        datetime created_at
        datetime last_login
    }

    SIMULATIONS {
        string id PK
        string name
        string description
        string status
        json electron_beam_params
        json undulator_params
        json advanced_params
        string created_by FK
        datetime created_at
        datetime updated_at
        datetime started_at
        datetime completed_at
        string priority
        integer progress
        string current_step
        string error_message
    }

    SIMULATION_RESULTS {
        string id PK
        string simulation_id FK
        float saturation_power
        float saturation_length
        float gain_length
        float peak_wavelength
        float bandwidth
        float final_energy_spread
        float efficiency
        float brightness
        float pulse_duration
        json power_time_series
        json spectrum_data
        json phase_space_data
        json radiation_field_data
        datetime created_at
    }

    ALERTS {
        string id PK
        string simulation_id FK
        datetime timestamp
        string type
        string severity
        string message
        json data
        string status
        string reviewed_by FK
        datetime reviewed_at
        string review_comment
    }

    ADJUSTMENT_LOGS {
        string id PK
        string simulation_id FK
        datetime timestamp
        string adjusted_by FK
        string parameter_name
        float old_value
        float new_value
        string reason
        string review_status
        string reviewed_by FK
        datetime reviewed_at
    }

    APPROVALS {
        string id PK
        string simulation_id FK
        string type
        string approver_id FK
        string approver_name
        string status
        string comments
        datetime created_at
    }

    RECOMMENDATIONS {
        string id PK
        string simulation_id FK
        string type
        string name
        string description
        json parameters
        json predicted_performance
        float historical_success_rate
        datetime created_at
        boolean applied
        datetime applied_at
    }

    THRESHOLD_CONFIGS {
        integer id PK
        float max_gain_oscillation
        float max_energy_spread
        float max_power_deviation
        integer consecutive_simulations_for_deviation
        boolean auto_adjust_enabled
        datetime updated_at
    }

    DAILY_STATISTICS {
        date date PK
        integer total_simulations
        integer completed_simulations
        float completion_rate
        float avg_gain_length
        integer optimization_convergences
        integer alerts_count
        json power_deviation_data
    }
```

### 6.2 DDL语句

```sql
-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('accelerator_physicist', 'fel_physicist', 'experiment_lead', 'chief_scientist', 'admin')),
    active INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME
);

-- 模拟任务表
CREATE TABLE IF NOT EXISTS simulations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending_validation',
    electron_beam_params JSON NOT NULL,
    undulator_params JSON NOT NULL,
    advanced_params JSON NOT NULL,
    created_by TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at DATETIME,
    completed_at DATETIME,
    priority TEXT NOT NULL DEFAULT 'medium',
    progress INTEGER NOT NULL DEFAULT 0,
    current_step TEXT,
    error_message TEXT,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 模拟结果表
CREATE TABLE IF NOT EXISTS simulation_results (
    id TEXT PRIMARY KEY,
    simulation_id TEXT NOT NULL UNIQUE,
    saturation_power REAL NOT NULL,
    saturation_length REAL NOT NULL,
    gain_length REAL NOT NULL,
    peak_wavelength REAL NOT NULL,
    bandwidth REAL NOT NULL,
    final_energy_spread REAL NOT NULL,
    efficiency REAL NOT NULL,
    brightness REAL NOT NULL,
    pulse_duration REAL NOT NULL,
    power_time_series JSON NOT NULL,
    spectrum_data JSON NOT NULL,
    phase_space_data JSON NOT NULL,
    radiation_field_data JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE
);

-- 预警信息表
CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    simulation_id TEXT NOT NULL,
    timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    type TEXT NOT NULL,
    severity TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSON NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    reviewed_by TEXT,
    reviewed_at DATETIME,
    review_comment TEXT,
    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- 调整日志表
CREATE TABLE IF NOT EXISTS adjustment_logs (
    id TEXT PRIMARY KEY,
    simulation_id TEXT NOT NULL,
    timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    adjusted_by TEXT NOT NULL,
    parameter_name TEXT NOT NULL,
    old_value REAL NOT NULL,
    new_value REAL NOT NULL,
    reason TEXT NOT NULL,
    review_status TEXT NOT NULL DEFAULT 'pending',
    reviewed_by TEXT,
    reviewed_at DATETIME,
    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE,
    FOREIGN KEY (adjusted_by) REFERENCES users(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- 审批记录表
CREATE TABLE IF NOT EXISTS approvals (
    id TEXT PRIMARY KEY,
    simulation_id TEXT NOT NULL,
    type TEXT NOT NULL,
    approver_id TEXT NOT NULL,
    approver_name TEXT NOT NULL,
    status TEXT NOT NULL,
    comments TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE,
    FOREIGN KEY (approver_id) REFERENCES users(id)
);

-- 推荐方案表
CREATE TABLE IF NOT EXISTS recommendations (
    id TEXT PRIMARY KEY,
    simulation_id TEXT,
    type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    parameters JSON NOT NULL,
    predicted_performance JSON NOT NULL,
    historical_success_rate REAL NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    applied INTEGER NOT NULL DEFAULT 0,
    applied_at DATETIME,
    FOREIGN KEY (simulation_id) REFERENCES simulations(id)
);

-- 阈值配置表
CREATE TABLE IF NOT EXISTS threshold_configs (
    id INTEGER PRIMARY KEY DEFAULT 1,
    max_gain_oscillation REAL NOT NULL DEFAULT 10.0,
    max_energy_spread REAL NOT NULL DEFAULT 2.0,
    max_power_deviation REAL NOT NULL DEFAULT 15.0,
    consecutive_simulations_for_deviation INTEGER NOT NULL DEFAULT 3,
    auto_adjust_enabled INTEGER NOT NULL DEFAULT 1,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (id = 1)
);

-- 每日统计表
CREATE TABLE IF NOT EXISTS daily_statistics (
    date DATE PRIMARY KEY,
    total_simulations INTEGER NOT NULL DEFAULT 0,
    completed_simulations INTEGER NOT NULL DEFAULT 0,
    completion_rate REAL NOT NULL DEFAULT 0,
    avg_gain_length REAL NOT NULL DEFAULT 0,
    optimization_convergences INTEGER NOT NULL DEFAULT 0,
    alerts_count INTEGER NOT NULL DEFAULT 0,
    power_deviation_data JSON
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_simulations_status ON simulations(status);
CREATE INDEX IF NOT EXISTS idx_simulations_created_by ON simulations(created_by);
CREATE INDEX IF NOT EXISTS idx_simulations_created_at ON simulations(created_at);
CREATE INDEX IF NOT EXISTS idx_alerts_simulation_id ON alerts(simulation_id);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
CREATE INDEX IF NOT EXISTS idx_approvals_simulation_id ON approvals(simulation_id);
CREATE INDEX IF NOT EXISTS idx_adjustment_logs_simulation_id ON adjustment_logs(simulation_id);

-- 初始阈值配置
INSERT OR IGNORE INTO threshold_configs (id) VALUES (1);
```
