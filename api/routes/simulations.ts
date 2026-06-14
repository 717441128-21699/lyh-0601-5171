import { Router, type Request, type Response } from 'express';
import simulationController from '../controllers/SimulationController.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import type { UserRole } from '../../shared/index.js';

const router = Router();

router.use(authMiddleware);

router.post(
  '/',
  requireRole('accelerator_physicist', 'fel_physicist', 'admin'),
  (req: Request, res: Response) => simulationController.createSimulation(req as any, res)
);

router.get('/', (req: Request, res: Response) =>
  simulationController.getSimulations(req as any, res)
);

router.get('/overview', (req: Request, res: Response) =>
  simulationController.getOverview(req as any, res)
);

router.get('/trends', (req: Request, res: Response) =>
  simulationController.getTrends(req as any, res)
);

router.get('/spectrum-comparison', (req: Request, res: Response) =>
  simulationController.getSpectrumComparison(req as any, res)
);

router.get('/alerts', (req: Request, res: Response) =>
  simulationController.getAlerts(req as any, res)
);

router.get('/recommendations', (req: Request, res: Response) =>
  simulationController.getRecommendations(req as any, res)
);

router.get('/pending-approvals', (req: Request, res: Response) =>
  simulationController.getPendingApprovals(req as any, res)
);

router.get('/threshold-config', (req: Request, res: Response) =>
  simulationController.getThresholdConfig(req as any, res)
);

router.put(
  '/threshold-config',
  requireRole('admin', 'chief_scientist'),
  (req: Request, res: Response) => simulationController.updateThresholdConfig(req as any, res)
);

router.get('/suspended-configs', (req: Request, res: Response) =>
  simulationController.getSuspendedConfigs(req as any, res)
);

router.post(
  '/suspended-configs/resume',
  requireRole('admin', 'chief_scientist'),
  (req: Request, res: Response) => simulationController.resumeConfig(req as any, res)
);

router.get('/:id', (req: Request, res: Response) =>
  simulationController.getSimulation(req as any, res)
);

router.get('/:id/result', (req: Request, res: Response) =>
  simulationController.getSimulationResult(req as any, res)
);

router.post('/:id/retry', (req: Request, res: Response) =>
  simulationController.retrySimulation(req as any, res)
);

router.post(
  '/:id/approve-beam',
  requireRole('accelerator_physicist', 'chief_scientist', 'admin'),
  (req: Request, res: Response) => simulationController.approveBeamQuality(req as any, res)
);

router.post(
  '/:id/approve-radiation',
  requireRole('experiment_lead', 'chief_scientist', 'admin'),
  (req: Request, res: Response) => simulationController.approveRadiationPerformance(req as any, res)
);

router.post(
  '/:id/adjust',
  requireRole('fel_physicist', 'chief_scientist', 'admin'),
  (req: Request, res: Response) => simulationController.adjustAndRestart(req as any, res)
);

router.post('/alerts/:id/review', (req: Request, res: Response) =>
  simulationController.reviewAlert(req as any, res)
);

router.post(
  '/recommendations/:id/apply',
  requireRole('fel_physicist', 'chief_scientist', 'admin'),
  (req: Request, res: Response) => simulationController.applyRecommendation(req as any, res)
);

router.get('/:id/export', (req: Request, res: Response) =>
  simulationController.exportData(req as any, res)
);

router.get('/:id/report', (req: Request, res: Response) =>
  simulationController.downloadReport(req as any, res)
);

export default router;
