import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

const WINDOWED = ['/api/metrics/sparkline', '/api/charts/timeseries', '/api/charts/messages'];

test('Selected time range persists across modules', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const topBar = page.getByRole('banner');
  const nav = page.getByRole('navigation');
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();

  // When: the user selects 1H, goes to Devices, then back to Dashboard
  await topBar.getByRole('button', { name: '1H', exact: true }).click();
  await expect(topBar.getByRole('button', { name: '1H', exact: true })).toHaveClass(/\bactive\b/);

  await nav.getByRole('button', { name: 'Devices' }).click();
  await expect(page.getByRole('heading', { name: 'Device Management' })).toBeVisible();
  await expect(topBar.getByRole('button', { name: '1H', exact: true })).toHaveClass(/\bactive\b/);

  const windows = [];
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (WINDOWED.includes(u.pathname)) windows.push({ path: u.pathname, hours: u.searchParams.get('hours') });
  });
  await nav.getByRole('button', { name: 'Dashboard' }).click();

  // Then: 1H is still the active range in the top bar
  await expect(topBar.getByRole('button', { name: '1H', exact: true })).toHaveClass(/\bactive\b/);
  for (const other of ['6H', '24H', '7D', '30D']) {
    await expect(topBar.getByRole('button', { name: other, exact: true })).not.toHaveClass(/\bactive\b/);
  }
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();

  // And the dashboard views load 1H data, not the 24H default
  await expect
    .poll(() => WINDOWED.every((p) => windows.some((w) => w.path === p)), { timeout: 5000 })
    .toBe(true);
  expect(windows.filter((w) => w.hours !== '1')).toEqual([]);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_5');
});
