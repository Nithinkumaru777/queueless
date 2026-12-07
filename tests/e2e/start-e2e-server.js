const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { MongoMemoryServer } = require(path.resolve(
  __dirname,
  '../../server/node_modules/mongodb-memory-server'
));

async function main() {
  const mongod = await MongoMemoryServer.create({
    binary: { version: '7.0.14' },
  });
  const uri = mongod.getUri();

  process.env.PORT = process.env.PORT || '5000';
  process.env.MONGO_URI = uri;
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'queueless_e2e_jwt_secret';
  process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

  console.log('[E2E Server] Seeding in-memory MongoDB...');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../server/src/seed/seed.js')], {
    env: { ...process.env },
    stdio: 'inherit',
  });

  const { connectDB } = require('../../server/src/config/db');
  const { createApp } = require('../../server/src/app');
  const { initSocket } = require('../../server/src/sockets');

  await connectDB(uri);
  const app = createApp();
  const httpServer = http.createServer(app);
  initSocket(httpServer);

  const port = Number(process.env.PORT) || 5000;
  httpServer.listen(port, () => {
    console.log(`[E2E Server] Listening on http://localhost:${port}`);
  });

  const shutdown = async () => {
    httpServer.close();
    await mongod.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[E2E Server] Failed:', err);
  process.exit(1);
});
