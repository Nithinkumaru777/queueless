require('dotenv').config();

const http = require('http');
const { connectDB } = require('./src/config/db');
const { createApp } = require('./src/app');
const { initSocket } = require('./src/sockets');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB(process.env.MONGO_URI);

    const app = createApp();
    const httpServer = http.createServer(app);
    initSocket(httpServer);

    httpServer.listen(PORT, () => {
      console.log(`[QueueLess Server] REST API listening on http://localhost:${PORT}/api`);
      console.log(`[QueueLess Server] Socket.io ready on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[QueueLess Server] Failed to start:', err.message);
    process.exit(1);
  }
}

startServer();
