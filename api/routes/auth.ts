import { Router, type Request, type Response } from 'express';
import authController from '../controllers/AuthController.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import type { UserRole } from '../../shared/index.js';

const router = Router();

router.post('/login', (req: Request, res: Response) =>
  authController.login(req as any, res)
);

router.get('/me', authMiddleware, (req: Request, res: Response) =>
  authController.getCurrentUser(req as any, res)
);

router.get(
  '/users',
  authMiddleware,
  requireRole('admin'),
  (req: Request, res: Response) => authController.getUsers(req as any, res)
);

router.post(
  '/users',
  authMiddleware,
  requireRole('admin'),
  (req: Request, res: Response) => authController.createUser(req as any, res)
);

router.put(
  '/users/:id',
  authMiddleware,
  requireRole('admin'),
  (req: Request, res: Response) => authController.updateUser(req as any, res)
);

router.post(
  '/users/:id/toggle',
  authMiddleware,
  requireRole('admin'),
  (req: Request, res: Response) => authController.toggleUserActive(req as any, res)
);

export default router;
