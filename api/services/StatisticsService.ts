import { db } from '../db/config.js';
import logger from '../utils/logger.js';
import type { DailyStatistics, ThresholdConfig } from '../../shared/index.js';

export class StatisticsService {
  async getThresholdConfig(): Promise<ThresholdConfig> {
    await db.read();
    return db.data.thresholdConfig;
  }

  async updateThresholdConfig(config: Partial<ThresholdConfig>): Promise<ThresholdConfig> {
    await db.read();

    db.data.thresholdConfig = {
      ...db.data.thresholdConfig,
      ...config,
    };

    await db.write();
    logger.info('Threshold config updated');
    return db.data.thresholdConfig;
  }

  async getDailyStatistics(date?: string): Promise<DailyStatistics[]> {
    await db.read();

    if (date) {
      const stat = db.data.dailyStatistics.find((s) => s.date === date);
      return stat ? [stat] : [];
    }

    return db.data.dailyStatistics.slice(-30);
  }

  async getTrendsData(days: number = 30) {
    await db.read();

    const simulations = db.data.simulations;
    const results = db.data.simulationResults;

    const dailyData: Record<string, any> = {};
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      dailyData[dateStr] = {
        date: dateStr,
        total: 0,
        completed: 0,
        gainLengths: [] as number[],
        alerts: 0,
      };
    }

    simulations.forEach((sim) => {
      const dateStr = sim.createdAt.split('T')[0];
      if (dailyData[dateStr]) {
        dailyData[dateStr].total++;
        if (sim.status === 'completed' || sim.status === 'approved') {
          dailyData[dateStr].completed++;
        }
      }
    });

    results.forEach((result) => {
      const sim = simulations.find((s) => s.id === result.simulationId);
      if (sim) {
        const dateStr = sim.createdAt.split('T')[0];
        if (dailyData[dateStr]) {
          dailyData[dateStr].gainLengths.push(result.gainLength);
        }
      }
    });

    const alerts = db.data.alerts;
    alerts.forEach((alert) => {
      const dateStr = alert.timestamp.split('T')[0];
      if (dailyData[dateStr]) {
        dailyData[dateStr].alerts++;
      }
    });

    return Object.values(dailyData).map((d) => ({
      ...d,
      completionRate: d.total > 0 ? (d.completed / d.total) * 100 : 0,
      avgGainLength:
        d.gainLengths.length > 0
          ? d.gainLengths.reduce((a: number, b: number) => a + b, 0) / d.gainLengths.length
          : 0,
    }));
  }

  async getOverview() {
    await db.read();

    const simulations = db.data.simulations;
    const results = db.data.simulationResults;
    const alerts = db.data.alerts;
    const pendingAlerts = alerts.filter((a) => a.status === 'pending');
    const pendingApprovals = simulations.filter(
      (s) => s.status === 'awaiting_beam_approval' || s.status === 'awaiting_radiation_approval'
    );

    const today = new Date().toISOString().split('T')[0];
    const todaySimulations = simulations.filter((s) => s.createdAt.startsWith(today));

    const completedSims = simulations.filter(
      (s) => s.status === 'completed' || s.status === 'approved'
    );

    const avgGainLength =
      results.length > 0
        ? results.reduce((sum, r) => sum + r.gainLength, 0) / results.length
        : 0;

    const avgEfficiency =
      results.length > 0
        ? results.reduce((sum, r) => sum + r.efficiency, 0) / results.length
        : 0;

    const powerDeviationData = this.calculatePowerDeviations();

    return {
      totalSimulations: simulations.length,
      todaySimulations: todaySimulations.length,
      completedSimulations: completedSims.length,
      completionRate:
        simulations.length > 0 ? (completedSims.length / simulations.length) * 100 : 0,
      pendingAlerts: pendingAlerts.length,
      pendingApprovals: pendingApprovals.length,
      avgGainLength,
      avgEfficiency,
      totalAlerts: alerts.length,
      suspendedConfigs: db.data.suspendedConfigs.length,
      powerDeviationData,
      statusDistribution: this.getStatusDistribution(simulations),
    };
  }

  private getStatusDistribution(simulations: any[]) {
    const distribution: Record<string, number> = {};
    simulations.forEach((sim) => {
      distribution[sim.status] = (distribution[sim.status] || 0) + 1;
    });
    return distribution;
  }

  private calculatePowerDeviations() {
    const results = db.data.simulationResults;
    const simulations = db.data.simulations;

    const configGroups: Record<string, number[]> = {};

    results.forEach((result) => {
      const sim = simulations.find((s) => s.id === result.simulationId);
      if (sim) {
        const key = `${sim.undulatorParams.periodLength}_${sim.undulatorParams.peakField}_${sim.undulatorParams.segments}`;
        if (!configGroups[key]) {
          configGroups[key] = [];
        }
        configGroups[key].push(result.saturationPower);
      }
    });

    return Object.entries(configGroups)
      .filter(([_, powers]) => powers.length >= 3)
      .map(([config, powers]) => {
        const avg = powers.reduce((a, b) => a + b, 0) / powers.length;
        const maxDeviation =
          Math.max(...powers.map((p) => Math.abs(p - avg))) / avg * 100;
        return {
          config,
          count: powers.length,
          avgPower: avg,
          maxDeviation,
          powers: powers.slice(-5),
        };
      })
      .sort((a, b) => b.maxDeviation - a.maxDeviation)
      .slice(0, 10);
  }

  async getSpectrumComparison() {
    await db.read();

    const results = db.data.simulationResults.slice(-10);

    return results.map((result) => ({
      simulationId: result.simulationId,
      peakWavelength: result.peakWavelength,
      bandwidth: result.bandwidth,
      spectrumData: result.spectrumData,
    }));
  }

  async updateDailyStatistics() {
    await db.read();

    const today = new Date().toISOString().split('T')[0];
    const simulations = db.data.simulations.filter((s) => s.createdAt.startsWith(today));
    const results = db.data.simulationResults.filter((r) => r.createdAt.startsWith(today));
    const alerts = db.data.alerts.filter((a) => a.timestamp.startsWith(today));

    const completed = simulations.filter(
      (s) => s.status === 'completed' || s.status === 'approved'
    );

    const avgGainLength =
      results.length > 0
        ? results.reduce((sum, r) => sum + r.gainLength, 0) / results.length
        : 0;

    const existingIndex = db.data.dailyStatistics.findIndex((s) => s.date === today);
    const dailyStat: DailyStatistics = {
      date: today,
      totalSimulations: simulations.length,
      completedSimulations: completed.length,
      completionRate: simulations.length > 0 ? (completed.length / simulations.length) * 100 : 0,
      avgGainLength,
      optimizationConvergences: results.filter((r) => r.efficiency > 1).length,
      alertsCount: alerts.length,
      powerDeviationData: this.calculatePowerDeviations().map((d) => d.maxDeviation),
    };

    if (existingIndex >= 0) {
      db.data.dailyStatistics[existingIndex] = dailyStat;
    } else {
      db.data.dailyStatistics.push(dailyStat);
    }

    await db.write();
    logger.info('Daily statistics updated');
  }
}

export const statisticsService = new StatisticsService();
export default statisticsService;
