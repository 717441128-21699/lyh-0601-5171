import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/config.js';
import logger from '../utils/logger.js';
import felEngine from '../engines/felEngine.js';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { validateSimulationParams } from '../utils/simulationMath.js';
import type {
  Simulation,
  SimulationResult,
  CreateSimulationRequest,
  SimulationStreamData,
  DataPoint,
  PhaseSpacePoint,
  RadiationFieldPoint,
} from '../../shared/index.js';

export interface ExportFilters {
  minEnergy?: number;
  maxEnergy?: number;
  minPeriod?: number;
  maxPeriod?: number;
  minWavelength?: number;
  maxWavelength?: number;
}

export interface SimulationListQuery {
  page?: number;
  pageSize?: number;
  status?: string;
  createdBy?: string;
  priority?: string;
  search?: string;
}

export interface SimulationListResponse {
  simulations: Simulation[];
  total: number;
  page: number;
  pageSize: number;
}

export class SimulationService {
  async createSimulation(
    request: CreateSimulationRequest,
    userId: string
  ): Promise<Simulation> {
    const validation = validateSimulationParams(
      request.electronBeamParams,
      request.undulatorParams,
      request.advancedParams
    );

    if (!validation.valid) {
      throw new Error(validation.errors.join('; '));
    }

    await db.read();

    const simulation: Simulation = {
      id: uuidv4(),
      name: request.name,
      description: request.description,
      status: 'pending_validation',
      electronBeamParams: request.electronBeamParams,
      undulatorParams: request.undulatorParams,
      advancedParams: request.advancedParams,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      priority: request.priority || 'medium',
      progress: 0,
    };

    db.data.simulations.push(simulation);
    await db.write();

    logger.info(`Simulation ${simulation.id} created by user ${userId}`);

    setImmediate(() => {
      felEngine.startSimulation(simulation.id);
    });

    return simulation;
  }

  async getSimulations(
    query: SimulationListQuery,
    userId: string,
    userRole: string
  ): Promise<SimulationListResponse> {
    await db.read();

    let simulations = [...db.data.simulations];

    if (query.status) {
      simulations = simulations.filter((s) => s.status === query.status);
    }

    if (query.priority) {
      simulations = simulations.filter((s) => s.priority === query.priority);
    }

    if (query.search) {
      const searchLower = query.search.toLowerCase();
      simulations = simulations.filter(
        (s) =>
          s.name.toLowerCase().includes(searchLower) ||
          (s.description && s.description.toLowerCase().includes(searchLower))
      );
    }

    if (userRole === 'accelerator_physicist') {
      simulations = simulations.filter((s) => s.createdBy === userId);
    }

    simulations.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const total = simulations.length;
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;

    const paginatedSimulations = simulations.slice(start, end);

    return {
      simulations: paginatedSimulations,
      total,
      page,
      pageSize,
    };
  }

  async getSimulationById(simulationId: string): Promise<Simulation | null> {
    await db.read();
    return db.data.simulations.find((s) => s.id === simulationId) || null;
  }

  async getSimulationResult(simulationId: string): Promise<SimulationResult | null> {
    await db.read();
    return db.data.simulationResults.find((r) => r.simulationId === simulationId) || null;
  }

  async getAdjustmentLogs(simulationId: string) {
    await db.read();
    return db.data.adjustmentLogs.filter((l) => l.simulationId === simulationId);
  }

  async getAlerts(simulationId?: string) {
    await db.read();
    if (simulationId) {
      return db.data.alerts.filter((a) => a.simulationId === simulationId);
    }
    return db.data.alerts;
  }

  async reviewAlert(
    alertId: string,
    userId: string,
    status: 'reviewed' | 'resolved',
    comment?: string
  ) {
    await db.read();

    const alert = db.data.alerts.find((a) => a.id === alertId);
    if (!alert) {
      throw new Error('Alert not found');
    }

    alert.status = status;
    alert.reviewedBy = userId;
    alert.reviewedAt = new Date().toISOString();
    alert.reviewComment = comment;

    await db.write();

    logger.info(`Alert ${alertId} reviewed by user ${userId}`);

    return alert;
  }

  async adjustAndRestart(
    simulationId: string,
    parameterName: string,
    newValue: number,
    reason: string,
    userId: string
  ) {
    return felEngine.adjustAndRestart(
      simulationId,
      parameterName,
      newValue,
      reason,
      userId
    );
  }

  async registerStreamCallback(
    simulationId: string,
    callback: (data: SimulationStreamData) => void
  ) {
    felEngine.registerStreamCallback(simulationId, callback);
  }

  async unregisterStreamCallback(simulationId: string) {
    felEngine.unregisterStreamCallback(simulationId);
  }

  async exportData(
    simulationId: string,
    format: 'csv' | 'json' | 'field' | 'particle',
    filters?: ExportFilters
  ) {
    const simulation = await this.getSimulationById(simulationId);
    const result = await this.getSimulationResult(simulationId);
    if (!result || !simulation) {
      throw new Error('Simulation result not found');
    }

    if (filters) {
      const { minEnergy, maxEnergy, minPeriod, maxPeriod, minWavelength, maxWavelength } = filters;

      if (minEnergy !== undefined && simulation.electronBeamParams.energy < minEnergy) {
        throw new Error(`电子束能量 ${simulation.electronBeamParams.energy} MeV 低于最小值 ${minEnergy} MeV`);
      }
      if (maxEnergy !== undefined && simulation.electronBeamParams.energy > maxEnergy) {
        throw new Error(`电子束能量 ${simulation.electronBeamParams.energy} MeV 高于最大值 ${maxEnergy} MeV`);
      }
      if (minPeriod !== undefined && simulation.undulatorParams.periodLength < minPeriod) {
        throw new Error(`波荡器周期 ${simulation.undulatorParams.periodLength} mm 低于最小值 ${minPeriod} mm`);
      }
      if (maxPeriod !== undefined && simulation.undulatorParams.periodLength > maxPeriod) {
        throw new Error(`波荡器周期 ${simulation.undulatorParams.periodLength} mm 高于最大值 ${maxPeriod} mm`);
      }

      if (minWavelength !== undefined || maxWavelength !== undefined) {
        result.spectrumData = result.spectrumData.filter((p) => {
          if (minWavelength !== undefined && p.x < minWavelength) return false;
          if (maxWavelength !== undefined && p.x > maxWavelength) return false;
          return true;
        });
      }
    }

    switch (format) {
      case 'json':
        return JSON.stringify(result, null, 2);

      case 'csv':
        return this.generateCSV(result);

      case 'field':
        return this.generateFieldData(result.radiationFieldData);

      case 'particle':
        return this.generateParticleData(result.phaseSpaceData);

      default:
        throw new Error('Unsupported export format');
    }
  }

  private generateCSV(result: SimulationResult): string {
    let csv = '参数,值\n';
    csv += `饱和功率 (GW),${result.saturationPower}\n`;
    csv += `饱和长度 (m),${result.saturationLength}\n`;
    csv += `增益长度 (m),${result.gainLength}\n`;
    csv += `峰值波长 (nm),${result.peakWavelength}\n`;
    csv += `带宽 (%),${result.bandwidth}\n`;
    csv += `最终能量散度 (%),${result.finalEnergySpread}\n`;
    csv += `效率 (%),${result.efficiency}\n`;
    csv += `亮度,${result.brightness}\n`;
    csv += `脉冲时长 (fs),${result.pulseDuration}\n`;
    csv += '\n功率时域序列\n';
    csv += '位置 (m),功率 (GW)\n';
    result.powerTimeSeries.forEach((p) => {
      csv += `${p.x},${p.y}\n`;
    });
    csv += '\n频谱数据\n';
    csv += '波长 (nm),强度\n';
    result.spectrumData.forEach((p) => {
      csv += `${p.x},${p.y}\n`;
    });

    return csv;
  }

  private generateFieldData(data: RadiationFieldPoint[]): string {
    let csv = 'x (μm),y (μm),z (m),振幅,相位\n';
    data.forEach((p) => {
      csv += `${p.x},${p.y},${p.z},${p.amplitude},${p.phase}\n`;
    });
    return csv;
  }

  private generateParticleData(data: PhaseSpacePoint[]): string {
    let csv = '纵向位置 (m),能量 (MeV),权重\n';
    data.forEach((p) => {
      csv += `${p.z},${p.energy},${p.weight}\n`;
    });
    return csv;
  }

  async generateReport(simulationId: string): Promise<Uint8Array> {
    const simulation = await this.getSimulationById(simulationId);
    const result = await this.getSimulationResult(simulationId);

    if (!simulation || !result) {
      throw new Error('Simulation or result not found');
    }

    const pdfDoc = await PDFDocument.create();
    const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const timesRomanBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

    let page = pdfDoc.addPage([595, 842]);
    const { width, height } = page.getSize();

    page.drawText('自由电子激光模拟报告', {
      x: 50,
      y: height - 50,
      size: 20,
      font: timesRomanBold,
      color: rgb(0, 0.4, 0.8),
    });

    page.drawText(`任务名称: ${simulation.name}`, {
      x: 50,
      y: height - 100,
      size: 12,
      font: timesRoman,
    });

    page.drawText(`创建时间: ${new Date(simulation.createdAt).toLocaleString()}`, {
      x: 50,
      y: height - 120,
      size: 12,
      font: timesRoman,
    });

    page.drawText('一、输入参数', {
      x: 50,
      y: height - 170,
      size: 14,
      font: timesRomanBold,
    });

    page.drawText('电子束参数:', {
      x: 50,
      y: height - 200,
      size: 12,
      font: timesRomanBold,
    });

    const beamParams = simulation.electronBeamParams;
    page.drawText(`  能量: ${beamParams.energy} MeV`, {
      x: 70,
      y: height - 220,
      size: 11,
      font: timesRoman,
    });
    page.drawText(`  能量散度: ${beamParams.energySpread}%`, {
      x: 70,
      y: height - 235,
      size: 11,
      font: timesRoman,
    });
    page.drawText(`  发射度 (X): ${beamParams.emittanceX} mm·mrad`, {
      x: 70,
      y: height - 250,
      size: 11,
      font: timesRoman,
    });
    page.drawText(`  束团长度: ${beamParams.bunchLength} μm`, {
      x: 70,
      y: height - 265,
      size: 11,
      font: timesRoman,
    });
    page.drawText(`  峰值电流: ${beamParams.peakCurrent} kA`, {
      x: 70,
      y: height - 280,
      size: 11,
      font: timesRoman,
    });

    page.drawText('波荡器参数:', {
      x: 50,
      y: height - 310,
      size: 12,
      font: timesRomanBold,
    });

    const undParams = simulation.undulatorParams;
    page.drawText(`  周期长度: ${undParams.periodLength} mm`, {
      x: 70,
      y: height - 330,
      size: 11,
      font: timesRoman,
    });
    page.drawText(`  峰值磁场: ${undParams.peakField} T`, {
      x: 70,
      y: height - 345,
      size: 11,
      font: timesRoman,
    });
    page.drawText(`  分段数: ${undParams.segments}`, {
      x: 70,
      y: height - 360,
      size: 11,
      font: timesRoman,
    });
    page.drawText(`  偏振: ${undParams.polarization}`, {
      x: 70,
      y: height - 375,
      size: 11,
      font: timesRoman,
    });

    page.drawText('二、模拟结果', {
      x: 50,
      y: height - 420,
      size: 14,
      font: timesRomanBold,
    });

    page.drawText(`饱和功率: ${result.saturationPower.toFixed(4)} GW`, {
      x: 70,
      y: height - 450,
      size: 12,
      font: timesRoman,
    });
    page.drawText(`饱和长度: ${result.saturationLength.toFixed(4)} m`, {
      x: 70,
      y: height - 470,
      size: 12,
      font: timesRoman,
    });
    page.drawText(`增益长度: ${result.gainLength.toFixed(4)} m`, {
      x: 70,
      y: height - 490,
      size: 12,
      font: timesRoman,
    });
    page.drawText(`峰值波长: ${result.peakWavelength.toFixed(6)} nm`, {
      x: 70,
      y: height - 510,
      size: 12,
      font: timesRoman,
    });
    page.drawText(`带宽: ${result.bandwidth.toFixed(4)}%`, {
      x: 70,
      y: height - 530,
      size: 12,
      font: timesRoman,
    });
    page.drawText(`辐射效率: ${result.efficiency.toFixed(4)}%`, {
      x: 70,
      y: height - 550,
      size: 12,
      font: timesRoman,
    });
    page.drawText(`最终能量散度: ${result.finalEnergySpread.toFixed(4)}%`, {
      x: 70,
      y: height - 570,
      size: 12,
      font: timesRoman,
    });

    page.drawText('报告生成时间: ' + new Date().toLocaleString(), {
      x: 50,
      y: 50,
      size: 10,
      font: timesRoman,
      color: rgb(0.5, 0.5, 0.5),
    });

    const pdfBytes = await pdfDoc.save();
    return pdfBytes;
  }

  async getSuspendedConfigs() {
    await db.read();
    return db.data.suspendedConfigs;
  }

  async resumeConfig(configKey: string) {
    await db.read();
    const index = db.data.suspendedConfigs.indexOf(configKey);
    if (index !== -1) {
      db.data.suspendedConfigs.splice(index, 1);
      await db.write();
      logger.info(`Configuration ${configKey} resumed`);
    }
    return db.data.suspendedConfigs;
  }
}

export const simulationService = new SimulationService();
export default simulationService;
