import { Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from '../utils/jwt.js';
import logger from '../utils/logger.js';
import felEngine from '../engines/felEngine.js';
import type { SimulationStreamData } from '../../shared/index.js';

interface AuthenticatedWebSocket extends WebSocket {
  userId?: string;
  role?: string;
  simulationId?: string;
}

export class WebSocketService {
  private wss: WebSocketServer;
  private clients: Map<string, Set<AuthenticatedWebSocket>> = new Map();

  constructor(server: HTTPServer) {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.setupConnectionHandlers();
    this.setupEngineCallbacks();
  }

  private setupConnectionHandlers() {
    this.wss.on('connection', (ws: AuthenticatedWebSocket, req) => {
      const url = new URL(req.url || '', 'http://localhost');
      const token = url.searchParams.get('token');
      const simulationId = url.searchParams.get('simulationId');

      if (!token) {
        ws.close(401, '未授权');
        return;
      }

      try {
        const decoded = jwt.verifyToken(token);
        ws.userId = decoded.userId;
        ws.role = decoded.role;

        if (simulationId) {
          ws.simulationId = simulationId;
          this.addClient(simulationId, ws);
          logger.info(`WebSocket连接成功: 用户 ${decoded.userId} 监听模拟 ${simulationId}`);
        }

        ws.on('message', (data) => {
          try {
            const message = JSON.parse(data.toString());
            this.handleMessage(ws, message);
          } catch (error) {
            logger.error('WebSocket消息解析错误:', error);
          }
        });

        ws.on('close', () => {
          if (ws.simulationId) {
            this.removeClient(ws.simulationId, ws);
            logger.info(`WebSocket连接关闭: 用户 ${ws.userId} 离开模拟 ${ws.simulationId}`);
          }
        });

        ws.on('error', (error) => {
          logger.error('WebSocket错误:', error);
        });

        ws.send(JSON.stringify({ type: 'connected', message: '已连接到实时数据流' }));
      } catch (error) {
        logger.error('WebSocket认证失败:', error);
        ws.close(401, '认证失败');
      }
    });
  }

  private setupEngineCallbacks() {
    felEngine.registerGlobalStreamCallback((data: SimulationStreamData) => {
      this.broadcastToSimulation(data.simulationId, {
        type: 'simulation_update',
        data,
      });
    });
  }

  private handleMessage(ws: AuthenticatedWebSocket, message: any) {
    switch (message.type) {
      case 'subscribe':
        if (message.simulationId) {
          ws.simulationId = message.simulationId;
          this.addClient(message.simulationId, ws);
          logger.info(`用户 ${ws.userId} 订阅模拟 ${message.simulationId}`);
        }
        break;
      case 'unsubscribe':
        if (message.simulationId) {
          this.removeClient(message.simulationId, ws);
          logger.info(`用户 ${ws.userId} 取消订阅模拟 ${message.simulationId}`);
        }
        break;
      default:
        logger.warn('未知的WebSocket消息类型:', message.type);
    }
  }

  private addClient(simulationId: string, ws: AuthenticatedWebSocket) {
    if (!this.clients.has(simulationId)) {
      this.clients.set(simulationId, new Set());
    }
    this.clients.get(simulationId)!.add(ws);
  }

  private removeClient(simulationId: string, ws: AuthenticatedWebSocket) {
    const clients = this.clients.get(simulationId);
    if (clients) {
      clients.delete(ws);
      if (clients.size === 0) {
        this.clients.delete(simulationId);
      }
    }
  }

  broadcastToSimulation(simulationId: string, message: any) {
    const clients = this.clients.get(simulationId);
    if (clients) {
      const messageStr = JSON.stringify(message);
      clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(messageStr);
        }
      });
    }
  }

  broadcastAlert(alert: any) {
    this.broadcastToAll({
      type: 'alert',
      data: alert,
    });
  }

  broadcastToAll(message: any) {
    const messageStr = JSON.stringify(message);
    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageStr);
      }
    });
  }

  getClientCount(): number {
    let count = 0;
    this.clients.forEach((clients) => {
      count += clients.size;
    });
    return count;
  }

  close() {
    this.wss.close();
  }
}

let webSocketService: WebSocketService | null = null;

export const initWebSocket = (server: HTTPServer): WebSocketService => {
  webSocketService = new WebSocketService(server);
  return webSocketService;
};

export const getWebSocketService = (): WebSocketService | null => {
  return webSocketService;
};

export default {
  initWebSocket,
  getWebSocketService,
};
