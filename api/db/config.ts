import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  User,
  Simulation,
  SimulationResult,
  Alert,
  AdjustmentLog,
  Approval,
  Recommendation,
  ThresholdConfig,
  DailyStatistics,
} from '../../shared/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', '..', 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export interface DatabaseSchema {
  users: User[];
  simulations: Simulation[];
  simulationResults: SimulationResult[];
  alerts: Alert[];
  adjustmentLogs: AdjustmentLog[];
  approvals: Approval[];
  recommendations: Recommendation[];
  thresholdConfig: ThresholdConfig;
  dailyStatistics: DailyStatistics[];
  suspendedConfigs: string[];
}

const defaultData: DatabaseSchema = {
  users: [],
  simulations: [],
  simulationResults: [],
  alerts: [],
  adjustmentLogs: [],
  approvals: [],
  recommendations: [],
  thresholdConfig: {
    maxGainOscillation: 10.0,
    maxEnergySpread: 2.0,
    maxPowerDeviation: 15.0,
    consecutiveSimulationsForDeviation: 3,
    autoAdjustEnabled: true,
  },
  dailyStatistics: [],
  suspendedConfigs: [],
};

const dbFile = path.join(dataDir, 'db.json');
const adapter = new JSONFile<DatabaseSchema>(dbFile);
export const db = new Low<DatabaseSchema>(adapter, defaultData);

export const initDatabase = async () => {
  await db.read();

  if (!db.data) {
    db.data = defaultData;
  }

  if (!db.data.thresholdConfig) {
    db.data.thresholdConfig = defaultData.thresholdConfig;
  }

  if (!db.data.suspendedConfigs) {
    db.data.suspendedConfigs = [];
  }

  await db.write();
  console.log('Database initialized successfully');
};

export const getDatabase = async () => {
  await db.read();
  return db;
};

export default db;
