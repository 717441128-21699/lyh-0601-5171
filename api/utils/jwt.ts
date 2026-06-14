import jwt from 'jsonwebtoken';
import type { User } from '../../shared/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'fel-simulation-secret-key-2024';
const JWT_EXPIRES_IN = '24h';

export interface TokenPayload {
  userId: string;
  username: string;
  role: User['role'];
}

export const generateToken = (user: Omit<User, 'passwordHash'>) => {
  const payload: TokenPayload = {
    userId: user.id,
    username: user.username,
    role: user.role,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

export const verifyToken = (token: string): TokenPayload | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
};

export default {
  generateToken,
  verifyToken,
};
