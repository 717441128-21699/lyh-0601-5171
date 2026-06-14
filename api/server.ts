import app from './app.js';
import { initWebSocket } from './websocket/server.js';
import logger from './utils/logger.js';
import { getDatabase } from './db/config.js';

const PORT = process.env.PORT || 3001;

const server = app.listen(PORT, () => {
  logger.info(`Server ready on port ${PORT}`);
  logger.info(`API文档: http://localhost:${PORT}/api/health`);
});

initWebSocket(server);

const initializeDatabase = async () => {
  try {
    const db = await getDatabase();
    await db.read();
    logger.info('数据库初始化成功');
  } catch (error) {
    logger.error('数据库初始化失败:', error);
  }
};

initializeDatabase();

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

export default app;
