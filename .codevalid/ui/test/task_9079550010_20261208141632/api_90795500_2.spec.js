import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

const MODULES = [
  { button: 'Devices', title: 'Device Management' },
  { button: 'Analytics', title: 'Advanced Analytics' },
  { button: 'Alerts', title: 'Alerts & Notifications' },
  { button: 'Settings', title: 'System Settings' },
];

test('Non-dashboard modules show placeholder screen', async ({ page, baseURL }) => {
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const nav = page.getByRole('navigation');
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();

  for (const m of MODULES) {
    await nav.getByRole('button', { name: m.button }).click();
    await expect(page.getByRole('heading', { name: m.title })).toBeVisible();
    await expect(page.getByText('This module is under construction.')).toBeVisible();
    // No dashboard content on a placeholder module
    await expect(page.getByText('Active Devices')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toHaveCount(0);
    await expect(page.getByRole('table')).toHaveCount(0);
  }

  await nav.getByRole('button', { name: 'Dashboard' }).click();
  await expect(page.getByText('This module is under construction.')).toHaveCount(0);
  await expect(page.getByText('Active Devices')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Message Throughput' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_2');
});
