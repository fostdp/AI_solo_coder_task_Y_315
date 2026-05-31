const express = require('express');
const path = require('path');
const config = require('./config');
const db = require('./src/server/database');
const apiRoutes = require('./src/server/routes/api');
const middleware = require('./src/server/middleware');

const app = express();
const PORT = config.server.port;

app.use(middleware.cors);
app.use(middleware.noCacheJS);
app.use(express.json({ limit: '1mb' }));
app.use(middleware.jsonErrorHandler);

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'src/client')));

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: db ? 'connected' : 'disconnected'
  });
});

app.use('/api', apiRoutes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((req, res) => {
  res.status(404).json({ error: '接口不存在', path: req.path });
});

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({
    error: process.env.NODE_ENV === 'production' ? '服务器内部错误' : err.message
  });
});

async function startServer() {
  try {
    await db.init();
    app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════════════════════════╗
║                 古代豆腐制作模拟系统                         ║
╠══════════════════════════════════════════════════════════════╣
║  服务地址: http://${config.server.host}:${PORT}             ║
║  接口文档: http://${config.server.host}:${PORT}/api          ║
║  健康检查: http://${config.server.host}:${PORT}/health       ║
╠══════════════════════════════════════════════════════════════╣
║  数据库: ${db.db ? '已连接' : '未连接'}                       ║
║  知识库: 已加载古代豆腐工艺数据                              ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (err) {
    console.error('服务器启动失败:', err);
    process.exit(1);
  }
}

startServer();
