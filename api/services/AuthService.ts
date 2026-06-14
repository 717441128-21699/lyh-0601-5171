import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/config.js';
import { generateToken } from '../utils/jwt.js';
import logger from '../utils/logger.js';
import type { User, LoginRequest, LoginResponse, UserRole } from '../../shared/index.js';

interface CreateUserRequest {
  username: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export class AuthService {
  async login(request: LoginRequest): Promise<LoginResponse> {
    await db.read();

    const user = db.data.users.find((u) => u.username === request.username);
    if (!user) {
      throw new Error('用户名或密码错误');
    }

    if (!user.active) {
      throw new Error('用户账号已被禁用');
    }

    const userWithPassword = user as User & { passwordHash: string };
    const isPasswordValid = await bcrypt.compare(
      request.password,
      userWithPassword.passwordHash
    );

    if (!isPasswordValid) {
      throw new Error('用户名或密码错误');
    }

    user.lastLogin = new Date().toISOString();
    await db.write();

    const { passwordHash, ...userWithoutPassword } = userWithPassword;

    const token = generateToken(userWithoutPassword);

    logger.info(`User ${user.username} logged in successfully`);

    return {
      token,
      user: userWithoutPassword,
    };
  }

  async createUser(request: CreateUserRequest): Promise<Omit<User, 'passwordHash'>> {
    await db.read();

    const existingUser = db.data.users.find(
      (u) => u.username === request.username || u.email === request.email
    );

    if (existingUser) {
      throw new Error('用户名或邮箱已存在');
    }

    const passwordHash = await bcrypt.hash(request.password, 10);

    const newUser = {
      id: uuidv4(),
      username: request.username,
      name: request.name,
      email: request.email,
      passwordHash,
      role: request.role,
      active: true,
      createdAt: new Date().toISOString(),
    };

    db.data.users.push(newUser);
    await db.write();

    logger.info(`User ${request.username} created successfully`);

    const { passwordHash: _, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  }

  async updateUser(
    userId: string,
    updates: Partial<Omit<User, 'id' | 'createdAt'>> & { password?: string }
  ): Promise<Omit<User, 'passwordHash'>> {
    await db.read();

    const userIndex = db.data.users.findIndex((u) => u.id === userId);
    if (userIndex === -1) {
      throw new Error('用户不存在');
    }

    const user = db.data.users[userIndex] as User & { passwordHash: string };

    if (updates.username) {
      const existingUser = db.data.users.find(
        (u) => u.username === updates.username && u.id !== userId
      );
      if (existingUser) {
        throw new Error('用户名已存在');
      }
    }

    if (updates.email) {
      const existingUser = db.data.users.find(
        (u) => u.email === updates.email && u.id !== userId
      );
      if (existingUser) {
        throw new Error('邮箱已存在');
      }
    }

    if (updates.password) {
      user.passwordHash = await bcrypt.hash(updates.password, 10);
      delete updates.password;
    }

    db.data.users[userIndex] = {
      ...user,
      ...updates,
      updatedAt: new Date().toISOString(),
    } as any;

    await db.write();

    const { passwordHash, ...userWithoutPassword } = db.data.users[userIndex] as User & {
      passwordHash: string;
    };

    logger.info(`User ${userId} updated successfully`);

    return userWithoutPassword;
  }

  async getUsers(): Promise<Omit<User, 'passwordHash'>[]> {
    await db.read();
    return db.data.users.map(({ passwordHash, ...user }) => user as Omit<User, 'passwordHash'>);
  }

  async getUserById(userId: string): Promise<Omit<User, 'passwordHash'> | null> {
    await db.read();
    const user = db.data.users.find((u) => u.id === userId);
    if (!user) return null;
    const { passwordHash, ...userWithoutPassword } = user as User & { passwordHash: string };
    return userWithoutPassword;
  }

  async toggleUserActive(userId: string, active: boolean): Promise<void> {
    await db.read();

    const user = db.data.users.find((u) => u.id === userId);
    if (!user) {
      throw new Error('用户不存在');
    }

    user.active = active;
    await db.write();

    logger.info(`User ${userId} ${active ? 'activated' : 'deactivated'}`);
  }
}

export const authService = new AuthService();
export default authService;
