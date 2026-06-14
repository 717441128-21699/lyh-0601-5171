import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/config.js';
import logger from '../utils/logger.js';
import type {
  Recommendation,
  Simulation,
  SimulationResult,
  UndulatorParams,
  ElectronBeamParams,
} from '../../shared/index.js';

interface SimulationPerformance {
  saturationPower: number;
  efficiency: number;
  undulatorParams: UndulatorParams;
  electronBeamParams: ElectronBeamParams;
}

export class RecommendationEngine {
  private historicalData: SimulationPerformance[] = [];

  private async loadHistoricalData() {
    await db.read();
    const results = db.data.simulationResults;
    const sims = db.data.simulations;

    this.historicalData = results
      .map((result) => {
        const sim = sims.find((s) => s.id === result.simulationId);
        if (!sim) return null;
        return {
          saturationPower: result.saturationPower,
          efficiency: result.efficiency,
          undulatorParams: sim.undulatorParams,
          electronBeamParams: sim.electronBeamParams,
        };
      })
      .filter((d): d is SimulationPerformance => d !== null);
  }

  async generateRecommendations(
    simulationId?: string,
    limit: number = 5
  ): Promise<Recommendation[]> {
    await this.loadHistoricalData();
    await db.read();

    const recommendations: Recommendation[] = [];

    const taperRecommendations = await this.generateTaperRecommendations(simulationId, limit / 2);
    const chirpRecommendations = await this.generateChirpRecommendations(simulationId, limit / 2);

    recommendations.push(...taperRecommendations, ...chirpRecommendations);

    for (const rec of recommendations) {
      const existing = db.data.recommendations.find(
        (r) => r.type === rec.type && r.name === rec.name
      );
      if (!existing) {
        db.data.recommendations.push(rec);
      }
    }

    await db.write();
    return recommendations;
  }

  private async generateTaperRecommendations(
    simulationId?: string,
    count: number = 3
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];

    if (this.historicalData.length === 0) {
      const defaultTapers = [
        { segments: 12, taperStart: 0.8, taperRate: 0.02 },
        { segments: 16, taperStart: 0.75, taperRate: 0.015 },
        { segments: 20, taperStart: 0.7, taperRate: 0.01 },
      ];

      for (let i = 0; i < count && i < defaultTapers.length; i++) {
        const config = defaultTapers[i];
        recommendations.push({
          id: uuidv4(),
          simulationId,
          type: 'undulator_taper',
          name: `波荡器锥度方案 ${i + 1}`,
          description: `优化锥度曲线以提升饱和功率，${config.segments}段，锥度起始点${config.taperStart * 100}%`,
          parameters: {
            segments: config.segments,
            taperStart: config.taperStart,
            taperRate: config.taperRate,
          },
          predictedPerformance: {
            saturationPower: 1.5 + i * 0.3,
            efficiency: 1.2 + i * 0.2,
            confidence: 0.75 + i * 0.05,
          },
          historicalSuccessRate: 0.65 + i * 0.1,
          createdAt: new Date().toISOString(),
          applied: false,
        });
      }
    } else {
      const sortedByPower = [...this.historicalData].sort(
        (a, b) => b.saturationPower - a.saturationPower
      );

      for (let i = 0; i < count && i < sortedByPower.length; i++) {
        const data = sortedByPower[i];
        const taperCurve = this.optimizeTaperCurve(data.undulatorParams);

        recommendations.push({
          id: uuidv4(),
          simulationId,
          type: 'undulator_taper',
          name: `优化锥度方案 ${i + 1}`,
          description: `基于历史最优结果优化，预计提升功率${((data.saturationPower / sortedByPower[sortedByPower.length - 1].saturationPower - 1) * 100).toFixed(1)}%`,
          parameters: {
            segments: data.undulatorParams.segments,
            segmentLength: data.undulatorParams.segmentLength,
            peakField: data.undulatorParams.peakField,
            taperCurve: taperCurve,
          },
          predictedPerformance: {
            saturationPower: data.saturationPower * 1.1,
            efficiency: data.efficiency * 1.05,
            confidence: 0.85,
          },
          historicalSuccessRate: this.calculateSuccessRate('undulator_taper'),
          createdAt: new Date().toISOString(),
          applied: false,
        });
      }
    }

    return recommendations;
  }

  private async generateChirpRecommendations(
    simulationId?: string,
    count: number = 3
  ): Promise<Recommendation[]> {
    const recommendations: Recommendation[] = [];

    if (this.historicalData.length === 0) {
      const defaultChirps = [
        { chirp: 0.0, compressionFactor: 1.0 },
        { chirp: 0.5, compressionFactor: 1.5 },
        { chirp: 1.0, compressionFactor: 2.0 },
      ];

      for (let i = 0; i < count && i < defaultChirps.length; i++) {
        const config = defaultChirps[i];
        recommendations.push({
          id: uuidv4(),
          simulationId,
          type: 'electron_chirp',
          name: `电子束啁啾方案 ${i + 1}`,
          description: `啁啾参数${config.chirp}，压缩因子${config.compressionFactor}，优化束团压缩以提升峰值电流`,
          parameters: {
            chirp: config.chirp,
            compressionFactor: config.compressionFactor,
          },
          predictedPerformance: {
            saturationPower: 1.2 + i * 0.2,
            efficiency: 1.0 + i * 0.15,
            confidence: 0.7 + i * 0.08,
          },
          historicalSuccessRate: 0.6 + i * 0.12,
          createdAt: new Date().toISOString(),
          applied: false,
        });
      }
    } else {
      const sortedByEfficiency = [...this.historicalData].sort(
        (a, b) => b.efficiency - a.efficiency
      );

      for (let i = 0; i < count && i < sortedByEfficiency.length; i++) {
        const data = sortedByEfficiency[i];
        const optimizedChirp = this.optimizeChirp(data.electronBeamParams);

        recommendations.push({
          id: uuidv4(),
          simulationId,
          type: 'electron_chirp',
          name: `优化啁啾方案 ${i + 1}`,
          description: `基于历史高效结果优化，预计提升效率${((data.efficiency / sortedByEfficiency[sortedByEfficiency.length - 1].efficiency - 1) * 100).toFixed(1)}%`,
          parameters: {
            chirp: optimizedChirp,
            compressionFactor: data.electronBeamParams.compressionFactor || 1.0,
            energySpread: data.electronBeamParams.energySpread * 0.9,
          },
          predictedPerformance: {
            saturationPower: data.saturationPower * 1.05,
            efficiency: data.efficiency * 1.15,
            confidence: 0.82,
          },
          historicalSuccessRate: this.calculateSuccessRate('electron_chirp'),
          createdAt: new Date().toISOString(),
          applied: false,
        });
      }
    }

    return recommendations;
  }

  private optimizeTaperCurve(undulatorParams: UndulatorParams): number[] {
    const { segments, peakField } = undulatorParams;
    const taperCurve: number[] = [];
    const taperStart = Math.floor(segments * 0.7);

    for (let i = 0; i < segments; i++) {
      if (i < taperStart) {
        taperCurve.push(peakField);
      } else {
        const taperRate = 0.02;
        const reduction = taperRate * (i - taperStart);
        taperCurve.push(peakField * (1 - reduction));
      }
    }

    return taperCurve;
  }

  private optimizeChirp(electronBeamParams: ElectronBeamParams): number {
    const baseChirp = electronBeamParams.chirp || 0;
    const optimizedChirp = baseChirp + (Math.random() - 0.3) * 0.5;
    return Math.max(0, Math.min(2, optimizedChirp));
  }

  private calculateSuccessRate(type: 'undulator_taper' | 'electron_chirp'): number {
    const typeData = this.historicalData.filter((d) => {
      if (type === 'undulator_taper') {
        return d.undulatorParams.taperCurve && d.undulatorParams.taperCurve.length > 0;
      } else {
        return d.electronBeamParams.chirp !== undefined && d.electronBeamParams.chirp > 0;
      }
    });

    if (typeData.length === 0) return 0.7;

    const avgEfficiency =
      typeData.reduce((sum, d) => sum + d.efficiency, 0) / typeData.length;
    const allAvgEfficiency =
      this.historicalData.reduce((sum, d) => sum + d.efficiency, 0) / this.historicalData.length;

    return Math.min(0.95, Math.max(0.5, avgEfficiency / allAvgEfficiency));
  }

  async applyRecommendation(recommendationId: string, userId: string): Promise<Recommendation> {
    await db.read();

    const recommendation = db.data.recommendations.find((r) => r.id === recommendationId);
    if (!recommendation) {
      throw new Error('Recommendation not found');
    }

    recommendation.applied = true;
    recommendation.appliedAt = new Date().toISOString();

    await db.write();

    logger.info(`Recommendation ${recommendationId} applied by user ${userId}`);

    return recommendation;
  }

  async getRecommendations(simulationId?: string): Promise<Recommendation[]> {
    await db.read();

    if (simulationId) {
      return db.data.recommendations.filter((r) => r.simulationId === simulationId);
    }

    return db.data.recommendations;
  }
}

export const recommendationEngine = new RecommendationEngine();
export default recommendationEngine;
