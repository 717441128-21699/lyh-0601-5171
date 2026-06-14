import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth.js';
import authService from '../services/AuthService.js';
import type { LoginRequest } from '../../shared/index.js';

export class AuthController {
  async login(req: AuthRequest, res: Response) {
    try {
      const request = req.body as LoginRequest;
      const result = await authService.login(request);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        error: error instanceof Error ? error.message : '登录失败',
      });
    }
  }

  async getCurrentUser(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: '未授权',
        });
      }

      const user = await authService.getUserById(req.user.userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          error: '用户不存在',
        });
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取用户信息失败',
      });
    }
  }

  async getUsers(req: AuthRequest, res: Response) {
    try {
      const users = await authService.getUsers();

      res.json({
        success: true,
        data: users,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: '获取用户列表失败',
      });
    }
  }

  async createUser(req: AuthRequest, res: Response) {
    try {
      const user = await authService.createUser(req.body);

      res.status(201).json({
        success: true,
        data: user,
        message: '用户创建成功',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '创建用户失败',
      });
    }
  }

  async updateUser(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const user = await authService.updateUser(id, req.body);

      res.json({
        success: true,
        data: user,
        message: '用户更新成功',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '更新用户失败',
      });
    }
  }

  async toggleUserActive(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { active } = req.body;

      await authService.toggleUserActive(id, active);

      res.json({
        success: true,
        message: `用户已${active ? '启用' : '禁用'}`,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : '操作失败',
      });
    }
  }
}

export const authController = new AuthController();
export default authController;
