import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.js';
import simulationService from '../services/SimulationService.js';
import workflowEngine from '../engines/workflowEngine.js';
import recommendationEngine from '../engines/recommendationEngine.js';
import statisticsService from '../services/StatisticsService.js';
import authService from '../services/AuthService.js';
import type { CreateSimulationRequest } from '../../shared/index.js';

export class SimulationController {
  async createSimulation(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const request = req.body as CreateSimulationRequest;
      const simulation = await simulationService.createSimulation(request, req.user.userId);

      res.status(201).json({
        success: true,
        data: simulation,
        message: '模拟任务创建成功，已开始执行',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '创建模拟任务失败',
      });
    }
  }

  async getSimulations(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const query = {
        page: parseInt(req.query.page as string) || 1,
        pageSize: parseInt(req.query.pageSize as string) || 20,
        status: req.query.status as string,
        priority: req.query.priority as string,
        search: req.query.search as string,
      };

      const result = await simulationService.getSimulations(
        query,
        req.user.userId,
        req.user.role
      );

      res.json({
        success: true,
        data: {
          items: result.simulations,
          total: result.total,
          page: result.page,
          pageSize: result.pageSize,
          totalPages: Math.ceil(result.total / result.pageSize),
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取模拟任务列表失败',
      });
    }
  }

  async getSimulation(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const simulation = await simulationService.getSimulationById(id);

      if (!simulation) {
        return res.status(404).json({
          success: false,
          error: '模拟任务不存在',
        });
      }

      const result = await simulationService.getSimulationResult(id);
      const alerts = await simulationService.getAlerts(id);
      const adjustmentLogs = await simulationService.getAdjustmentLogs(id);
      const approvals = await workflowEngine.getApprovals(id);

      res.json({
        success: true,
        data: {
          simulation,
          result,
          alerts,
          adjustmentLogs,
          approvals,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取模拟任务详情失败',
      });
    }
  }

  async getSimulationResult(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const result = await simulationService.getSimulationResult(id);

      if (!result) {
        return res.status(404).json({
          success: false,
          error: '模拟结果不存在',
        });
      }

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取模拟结果失败',
      });
    }
  }

  async retrySimulation(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const { id } = req.params;
      const simulation = await workflowEngine.retrySimulation(id, req.user.userId);

      res.json({
        success: true,
        data: simulation,
        message: '模拟任务已重新启动',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '重试失败',
      });
    }
  }

  async approveBeamQuality(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const { id } = req.params;
      const { approved, comments } = req.body;

      const user = await authService.getUserById(req.user.userId);
      if (!user) {
        return res.status(404).json({ success: false, error: '用户不存在' });
      }

      const approval = await workflowEngine.approveBeamQuality(
        id,
        user as any,
        approved,
        comments
      );

      res.json({
        success: true,
        data: approval,
        message: approved ? '束流品质验证通过' : '束流品质验证拒绝',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '审批失败',
      });
    }
  }

  async approveRadiationPerformance(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const { id } = req.params;
      const { approved, comments } = req.body;

      const user = await authService.getUserById(req.user.userId);
      if (!user) {
        return res.status(404).json({ success: false, error: '用户不存在' });
      }

      const approval = await workflowEngine.approveRadiationPerformance(
        id,
        user as any,
        approved,
        comments
      );

      res.json({
        success: true,
        data: approval,
        message: approved ? '辐射性能确认通过' : '辐射性能确认拒绝',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '审批失败',
      });
    }
  }

  async getPendingApprovals(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const simulations = await workflowEngine.getPendingApprovals(req.user.role);

      res.json({
        success: true,
        data: simulations,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取待审批列表失败',
      });
    }
  }

  async adjustAndRestart(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const { id } = req.params;
      const { parameterName, newValue, reason } = req.body;

      const simulation = await simulationService.adjustAndRestart(
        id,
        parameterName,
        newValue,
        reason,
        req.user.userId
      );

      res.json({
        success: true,
        data: simulation,
        message: '参数已调整，模拟已重新启动',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '调整失败',
      });
    }
  }

  async getAlerts(req: AuthRequest, res: Response) {
    try {
      const { simulationId } = req.query;
      const alerts = await simulationService.getAlerts(
        simulationId ? (simulationId as string) : undefined
      );

      res.json({
        success: true,
        data: alerts,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取预警列表失败',
      });
    }
  }

  async reviewAlert(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const { id } = req.params;
      const { status, comment } = req.body;

      const alert = await simulationService.reviewAlert(
        id,
        req.user.userId,
        status,
        comment
      );

      res.json({
        success: true,
        data: alert,
        message: '预警已复核',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '复核失败',
      });
    }
  }

  async getRecommendations(req: AuthRequest, res: Response) {
    try {
      const { simulationId } = req.query;
      const recommendations = await recommendationEngine.generateRecommendations(
        simulationId ? (simulationId as string) : undefined
      );

      res.json({
        success: true,
        data: recommendations,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取推荐方案失败',
      });
    }
  }

  async applyRecommendation(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: '未授权' });
      }

      const { id } = req.params;
      const recommendation = await recommendationEngine.applyRecommendation(
        id,
        req.user.userId
      );

      res.json({
        success: true,
        data: recommendation,
        message: '推荐方案已应用',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '应用失败',
      });
    }
  }

  async exportData(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const format = (req.query.format as string) || 'json';

      const filters = {
        minEnergy: req.query.minEnergy !== undefined ? parseFloat(req.query.minEnergy as string) : undefined,
        maxEnergy: req.query.maxEnergy !== undefined ? parseFloat(req.query.maxEnergy as string) : undefined,
        minPeriod: req.query.minPeriod !== undefined ? parseFloat(req.query.minPeriod as string) : undefined,
        maxPeriod: req.query.maxPeriod !== undefined ? parseFloat(req.query.maxPeriod as string) : undefined,
        minWavelength: req.query.minWavelength !== undefined ? parseFloat(req.query.minWavelength as string) : undefined,
        maxWavelength: req.query.maxWavelength !== undefined ? parseFloat(req.query.maxWavelength as string) : undefined,
      };

      const data = await simulationService.exportData(
        id,
        format as 'csv' | 'json' | 'field' | 'particle',
        filters
      );

      const fileName = `simulation_${id}_${format}.${format === 'json' ? 'json' : 'csv'}`;
      const mimeType = format === 'json' ? 'application/json' : 'text/csv';

      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Type', mimeType);
      res.send(data);
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '导出失败',
      });
    }
  }

  async downloadReport(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const pdfBytes = await simulationService.generateReport(id);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="FEL_Report_${id}.pdf"`);
      res.send(Buffer.from(pdfBytes));
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '生成报告失败',
      });
    }
  }

  async getOverview(req: AuthRequest, res: Response) {
    try {
      const overview = await statisticsService.getOverview();

      res.json({
        success: true,
        data: overview,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取概览数据失败',
      });
    }
  }

  async getTrends(req: AuthRequest, res: Response) {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const trends = await statisticsService.getTrendsData(days);

      res.json({
        success: true,
        data: trends,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取趋势数据失败',
      });
    }
  }

  async getSpectrumComparison(req: AuthRequest, res: Response) {
    try {
      const data = await statisticsService.getSpectrumComparison();

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取能谱对比数据失败',
      });
    }
  }

  async getThresholdConfig(req: AuthRequest, res: Response) {
    try {
      const config = await statisticsService.getThresholdConfig();

      res.json({
        success: true,
        data: config,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取阈值配置失败',
      });
    }
  }

  async updateThresholdConfig(req: AuthRequest, res: Response) {
    try {
      const config = await statisticsService.updateThresholdConfig(req.body);

      res.json({
        success: true,
        data: config,
        message: '阈值配置已更新',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '更新阈值配置失败',
      });
    }
  }

  async getSuspendedConfigs(req: AuthRequest, res: Response) {
    try {
      const configs = await simulationService.getSuspendedConfigs();

      res.json({
        success: true,
        data: configs,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取暂停配置列表失败',
      });
    }
  }

  async resumeConfig(req: AuthRequest, res: Response) {
    try {
      const { configKey } = req.body;
      const configs = await simulationService.resumeConfig(configKey);

      res.json({
        success: true,
        data: configs,
        message: '配置已恢复',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '恢复配置失败',
      });
    }
  }
}

export const simulationController = new SimulationController();
export default simulationController;
