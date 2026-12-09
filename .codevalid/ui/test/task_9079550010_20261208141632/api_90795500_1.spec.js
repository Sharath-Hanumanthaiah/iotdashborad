import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

test('Sidebar navigates between all five modules', async ({ page, baseURL }) => {
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const nav = page.getByRole('navigation');

  await nav.getByRole('button', { name: 'Dashboard' }).click();
  await expect(page.getByText('Active Devices')).toBeVisible();

  await nav.getByRole('button', { name: 'Devices' }).click();
  await expect(page.getByRole('heading', { name: 'Device Management' })).toBeVisible();

  await nav.getByRole('button', { name: 'Analytics' }).click();
  await expect(page.getByRole('heading', { name: 'Advanced Analytics' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Device Management' })).toHaveCount(0);

  await nav.getByRole('button', { name: 'Alerts' }).click();
  await expect(page.getByRole('heading', { name: 'Alerts & Notifications' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Advanced Analytics' })).toHaveCount(0);

  await nav.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'System Settings' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Alerts & Notifications' })).toHaveCount(0);

  await nav.getByRole('button', { name: 'Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'System Settings' })).toHaveCount(0);
  // Metric cards
  await expect(page.getByText('Active Devices')).toBeVisible();
  await expect(page.getByText('Success Rate')).toBeVisible();
  await expect(page.getByText('Critical Failures')).toBeVisible();
  await expect(page.getByText('Ingestion Rate')).toBeVisible();
  // Charts
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Message Throughput' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fleet Health' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Device Utilization Heatmap' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Battery vs. Signal Strength' })).toBeVisible();
  // Telemetry table
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_1');
});
