const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 60000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
    viewport: { width: 1280, height: 800 },
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node tests/e2e/start-e2e-server.js',
      port: 5000,
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
    },
    {
      command: 'npm --prefix client run dev',
      port: 5173,
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
      env: {
        VITE_USE_MOCK: 'false',
        VITE_API_URL: 'http://localhost:5000/api',
        VITE_SOCKET_URL: 'http://localhost:5000',
      },
    },
  ],
});
