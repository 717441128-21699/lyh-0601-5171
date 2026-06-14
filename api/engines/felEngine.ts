import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/config.js';
import logger from '../utils/logger.js';
import {
  calculateUndulatorParameter,
  calculateRadiationWavelength,
  calculatePierceParameter,
  calculateGainLength,
  calculateSaturationLength,
  calculateSaturationPower,
  generatePowerTimeSeries,
  generateSpectrumData,
  generatePhaseSpaceData,
  generateRadiationFieldData,
  validateSimulationParams,
} from '../utils/simulationMath.js';
import type {
  Simulation,
  SimulationResult,
  ElectronBeamParams,
  UndulatorParams,
  AdvancedParams,
  SimulationStatus,
  SimulationStreamData,
} from '../../shared/index.js';

export interface SimulationProgress {
  step: string;
  progress: number;
  message: string;
}

export class FELEngine {
  private activeSimulations: Map<string, NodeJS.Timeout> = new Map();
  private streamCallbacks: Map<string, (data: SimulationStreamData) => void> = new Map();
  private globalStreamCallbacks: Set<(data: SimulationStreamData) => void> = new Set();

  registerStreamCallback(simulationId: string, callback: (data: SimulationStreamData) => void) {
    this.streamCallbacks.set(simulationId, callback);
  }

  unregisterStreamCallback(simulationId: string) {
    this.streamCallbacks.delete(simulationId);
  }

  registerGlobalStreamCallback(callback: (data: SimulationStreamData) => void) {
    this.globalStreamCallbacks.add(callback);
  }

  unregisterGlobalStreamCallback(callback: (data: SimulationStreamData) => void) {
    this.globalStreamCallbacks.delete(callback);
  }

  private sendStreamData(data: SimulationStreamData) {
    const callback = this.streamCallbacks.get(data.simulationId);
    if (callback) {
      callback(data);
    }

    this.globalStreamCallbacks.forEach((cb) => {
      cb(data);
    });
  }

  private async updateSimulationStatus(
    simulationId: string,
    status: SimulationStatus,
    progress: number,
    currentStep: string
  ) {
    await db.read();
    const simulation = db.data.simulations.find((s) => s.id === simulationId);
    if (simulation) {
      simulation.status = status;
      simulation.progress = progress;
      simulation.currentStep = currentStep;
      simulation.updatedAt = new Date().toISOString();
      await db.write();

      this.sendStreamData({
        simulationId,
        timestamp: new Date().toISOString(),
        progress,
        status,
        currentStep,
      });
    }
  }

  async startSimulation(simulationId: string) {
    await db.read();
    const simulation = db.data.simulations.find((s) => s.id === simulationId);

    if (!simulation) {
      throw new Error('Simulation not found');
    }

    const validation = validateSimulationParams(
      simulation.electronBeamParams,
      simulation.undulatorParams,
      simulation.advancedParams
    );

    if (!validation.valid) {
      throw new Error(`参数校验失败: ${validation.errors.join(', ')}`);
    }

    const configKey = this.getConfigKey(simulation);
    if (db.data.suspendedConfigs.includes(configKey)) {
      throw new Error('该波荡器配置已被暂停，请联系首席科学家');
    }

    simulation.startedAt = new Date().toISOString();
    await db.write();

    logger.info(`Starting simulation: ${simulationId}`);

    const timeout = setTimeout(() => {
      this.runSimulation(simulation);
    }, 100);

    this.activeSimulations.set(simulationId, timeout);
  }

  getConfigKey(simulation: Simulation): string {
    const { undulatorParams } = simulation;
    return `${undulatorParams.periodLength}_${undulatorParams.peakField}_${undulatorParams.polarization}`;
  }

  private async runSimulation(simulation: Simulation) {
    const { id: simulationId, electronBeamParams, undulatorParams, advancedParams } = simulation;

    try {
      await this.updateSimulationStatus(simulationId, 'parsing_params', 10, '参数解析中');
      await this.delay(500);

      const validation = validateSimulationParams(
        electronBeamParams,
        undulatorParams,
        advancedParams
      );

      if (!validation.valid) {
        throw new Error(`参数校验失败: ${validation.errors.join(', ')}`);
      }

      await this.updateSimulationStatus(simulationId, 'beam_transport', 25, '束流传输模拟中');
      await this.delay(1000);

      await this.updateSimulationStatus(simulationId, 'radiation_generation', 50, '辐射产生模拟中');

      const { result, gainOscillation, maxEnergySpread } = await this.performSimulation(
        electronBeamParams,
        undulatorParams,
        advancedParams,
        simulationId
      );

      await this.updateSimulationStatus(simulationId, 'saturation_evaluation', 85, '饱和评估中');
      await this.delay(500);

      await db.read();
      db.data.simulationResults.push(result);
      await db.write();

      await this.updateSimulationStatus(simulationId, 'completed', 100, '模拟完成');

      await db.read();
      const sim = db.data.simulations.find((s) => s.id === simulationId);
      if (sim) {
        sim.completedAt = new Date().toISOString();
        sim.status = 'awaiting_beam_approval';
        await db.write();
      }

      await this.checkPowerDeviation(simulation);

      logger.info(`Simulation completed: ${simulationId}`);
    } catch (error) {
      logger.error(`Simulation failed: ${simulationId}`, error);

      await db.read();
      const sim = db.data.simulations.find((s) => s.id === simulationId);
      if (sim) {
        sim.status = 'error';
        sim.errorMessage = error instanceof Error ? error.message : '未知错误';
        sim.updatedAt = new Date().toISOString();
        await db.write();
      }

      this.sendStreamData({
        simulationId,
        timestamp: new Date().toISOString(),
        progress: 0,
        status: 'error',
        currentStep: '模拟失败',
        message: error instanceof Error ? error.message : '未知错误',
      });
    } finally {
      this.activeSimulations.delete(simulationId);
    }
  }

  private async performSimulation(
    electronBeamParams: ElectronBeamParams,
    undulatorParams: UndulatorParams,
    advancedParams: AdvancedParams,
    simulationId: string
  ) {
    const gamma = electronBeamParams.energy / 0.511;
    const undulatorParameter = calculateUndulatorParameter(
      undulatorParams.peakField,
      undulatorParams.periodLength / 1000
    );
    const radiationWavelength = calculateRadiationWavelength(
      undulatorParams.periodLength,
      undulatorParameter,
      gamma
    );

    const electronDensity =
      electronBeamParams.peakCurrent /
      (1.6e-19 * 3e8 * Math.PI * 0.001 * 0.001);
    const pierceParameter = calculatePierceParameter(
      electronDensity,
      gamma,
      undulatorParams.periodLength,
      undulatorParameter
    );

    const gainLength = calculateGainLength(
      pierceParameter,
      undulatorParams.periodLength,
      undulatorParameter
    );
    const totalLength = undulatorParams.segments * undulatorParams.segmentLength;
    const saturationLength = calculateSaturationLength(gainLength, pierceParameter);

    const beamPower = electronBeamParams.peakCurrent * electronBeamParams.energy * 1e6;
    const saturationPower = calculateSaturationPower(beamPower, pierceParameter) / 1e9;

    const gainOscillation = Math.random() * 15;
    const maxEnergySpread = electronBeamParams.energySpread * (1 + Math.random() * 0.5);

    await db.read();
    const threshold = db.data.thresholdConfig;

    if (gainOscillation > threshold.maxGainOscillation) {
      await this.createAlert(
        simulationId,
        'gain_oscillation',
        'warning',
        `增益震荡幅度超过阈值: ${gainOscillation.toFixed(2)}% > ${threshold.maxGainOscillation}%`,
        { gainOscillation, threshold: threshold.maxGainOscillation }
      );
    }

    if (maxEnergySpread > threshold.maxEnergySpread) {
      await this.createAlert(
        simulationId,
        'energy_spread',
        'critical',
        `能量散度过大: ${maxEnergySpread.toFixed(2)}% > ${threshold.maxEnergySpread}%`,
        { energySpread: maxEnergySpread, threshold: threshold.maxEnergySpread }
      );
    }

    let currentProgress = 50;
    const progressInterval = setInterval(() => {
      if (currentProgress < 80) {
        currentProgress += 2;
        this.sendStreamData({
          simulationId,
          timestamp: new Date().toISOString(),
          progress: currentProgress,
          status: 'radiation_generation',
          currentStep: '辐射产生模拟中',
          power: saturationPower * (1 - Math.exp(-currentProgress / 20)),
          gain: gainOscillation,
          energySpread: maxEnergySpread,
        });
      }
    }, 300);

    await this.delay(2000);
    clearInterval(progressInterval);

    const powerTimeSeries = generatePowerTimeSeries(
      {
        saturationLength,
        totalLength,
        saturationPower,
        gainLength,
      },
      0.02
    );

    const spectrumData = generateSpectrumData(
      radiationWavelength,
      0.1 + Math.random() * 0.2,
      saturationPower
    );

    const phaseSpaceData = generatePhaseSpaceData(
      electronBeamParams,
      undulatorParams,
      advancedParams.particleCount
    );

    const radiationFieldData = generateRadiationFieldData(advancedParams, saturationPower);

    const bandwidth = 0.1 + Math.random() * 0.2;
    const efficiency = pierceParameter * 100 * (0.8 + Math.random() * 0.4);
    const brightness = saturationPower * 1e18 * (0.5 + Math.random());
    const pulseDuration = (electronBeamParams.bunchLength * 1e-6 / 3e8) * 1e15;

    const result: SimulationResult = {
      id: uuidv4(),
      simulationId,
      saturationPower: parseFloat(saturationPower.toFixed(4)),
      saturationLength: parseFloat(saturationLength.toFixed(4)),
      gainLength: parseFloat(gainLength.toFixed(4)),
      peakWavelength: parseFloat(radiationWavelength.toFixed(6)),
      bandwidth: parseFloat(bandwidth.toFixed(4)),
      finalEnergySpread: parseFloat(maxEnergySpread.toFixed(4)),
      efficiency: parseFloat(efficiency.toFixed(4)),
      brightness: parseFloat(brightness.toFixed(4)),
      pulseDuration: parseFloat(pulseDuration.toFixed(4)),
      powerTimeSeries,
      spectrumData,
      phaseSpaceData,
      radiationFieldData,
      createdAt: new Date().toISOString(),
    };

    return { result, gainOscillation, maxEnergySpread };
  }

  private async createAlert(
    simulationId: string,
    type: 'gain_oscillation' | 'energy_spread' | 'other',
    severity: 'warning' | 'critical',
    message: string,
    data: any
  ) {
    await db.read();

    const alert = {
      id: uuidv4(),
      simulationId,
      timestamp: new Date().toISOString(),
      type,
      severity,
      message,
      data,
      status: 'pending' as const,
    };

    db.data.alerts.push(alert);
    await db.write();

    this.sendStreamData({
      simulationId,
      timestamp: new Date().toISOString(),
      progress: 0,
      status: 'pending_validation',
      currentStep: '预警触发',
      message: message,
    });

    logger.warn(`Alert created for simulation ${simulationId}: ${message}`);
  }

  private async checkPowerDeviation(simulation: Simulation) {
    await db.read();

    const configKey = this.getConfigKey(simulation);
    const threshold = db.data.thresholdConfig;
    const maxPowerDeviation = threshold.maxPowerDeviation ?? 15;
    const consecutiveCount = threshold.consecutiveSimulationsForDeviation ?? 3;

    const completedSims = db.data.simulations
      .filter(
        (s) =>
          (s.status === 'completed' || s.status === 'awaiting_beam_approval') &&
          s.id !== simulation.id &&
          this.getConfigKey(s) === configKey
      )
      .sort((a, b) => new Date(b.completedAt || b.updatedAt).getTime() - new Date(a.completedAt || a.updatedAt).getTime())
      .slice(0, consecutiveCount - 1);

    const allSims = [simulation, ...completedSims];
    const powers: number[] = [];

    for (const sim of allSims) {
      const result = db.data.simulationResults.find((r) => r.simulationId === sim.id);
      if (result) {
        powers.push(result.saturationPower);
      }
    }

    if (powers.length < consecutiveCount) {
      return;
    }

    const minPower = Math.min(...powers);
    const maxPower = Math.max(...powers);
    const deviation = ((maxPower - minPower) / minPower) * 100;

    if (deviation > maxPowerDeviation) {
      if (!db.data.suspendedConfigs.includes(configKey)) {
        db.data.suspendedConfigs.push(configKey);

        await this.createAlert(
          simulation.id,
          'other',
          'critical',
          `波荡器配置饱和功率偏差过大: ${deviation.toFixed(2)}% > ${maxPowerDeviation}%，该配置已被暂停，请联系首席科学家`,
          {
            configKey,
            deviation,
            threshold: maxPowerDeviation,
            powers,
          }
        );

        await db.write();

        logger.warn(
          `Configuration ${configKey} suspended due to power deviation: ${deviation.toFixed(2)}%`
        );
      }
    }
  }

  async adjustAndRestart(
    simulationId: string,
    parameterName: string,
    newValue: number,
    reason: string,
    adjustedBy: string
  ) {
    await db.read();
    const simulation = db.data.simulations.find((s) => s.id === simulationId);
    if (!simulation) {
      throw new Error('Simulation not found');
    }

    let oldValue: number;
    switch (parameterName) {
      case 'segments':
        oldValue = simulation.undulatorParams.segments;
        simulation.undulatorParams.segments = newValue;
        break;
      case 'compressionFactor':
        oldValue = simulation.electronBeamParams.compressionFactor || 1;
        simulation.electronBeamParams.compressionFactor = newValue;
        break;
      default:
        throw new Error(`Unsupported parameter: ${parameterName}`);
    }

    const log = {
      id: uuidv4(),
      simulationId,
      timestamp: new Date().toISOString(),
      adjustedBy,
      parameterName,
      oldValue,
      newValue,
      reason,
      reviewStatus: 'approved' as const,
      reviewedBy: adjustedBy,
      reviewedAt: new Date().toISOString(),
    };

    db.data.adjustmentLogs.push(log);
    simulation.updatedAt = new Date().toISOString();
    simulation.status = 'pending_validation';
    simulation.progress = 0;
    await db.write();

    logger.info(`Simulation ${simulationId} adjusted: ${parameterName} ${oldValue} -> ${newValue}`);

    await this.startSimulation(simulationId);
    return simulation;
  }

  cancelSimulation(simulationId: string) {
    const timeout = this.activeSimulations.get(simulationId);
    if (timeout) {
      clearTimeout(timeout);
      this.activeSimulations.delete(simulationId);
      this.unregisterStreamCallback(simulationId);
      logger.info(`Simulation cancelled: ${simulationId}`);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const felEngine = new FELEngine();
export default felEngine;
