import { defineConfig } from '@playwright/test';

const port = 5174;

export default defineConfig({
  testDir: 'tests',
  use: { baseURL: 'http://127.0.0.1:' + port, browserName: 'chromium' },
  webServer: {
    command: 'npm run preview -- --port ' + port + ' --strictPort',
    url: 'http://127.0.0.1:' + port,
    reuseExistingServer: true,
  },
});
