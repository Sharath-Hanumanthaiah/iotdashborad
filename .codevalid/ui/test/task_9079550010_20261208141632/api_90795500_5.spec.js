import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

const RANGES = ['1H', '6H', '24H', '7D', '30D'];
// Dashboard data requests that carry the time window (hours)
const WINDOWED = ['/api/metrics/sparkline', '/api/charts/timeseries', '/api/charts/messages'];

test('Selected time range persists across modules', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const topBar = page.getByRole('banner');
  const nav = page.getByRole('navigation');
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();

  // When: the user selects 1H
  await topBar.getByRole('button', { name: '1H', exact: true }).click();
  await expect(topBar.getByRole('button', { name: '1H', exact: true })).toHaveClass(/\bactive\b/);

  // ... moves to Devices
  await nav.getByRole('button', { name: 'Devices' }).click();
  await expect(page.getByRole('heading', { name: 'Device Management' })).toBeVisible();
  // the global range is still 1H on Devices
  await expect(topBar.getByRole('button', { name: '1H', exact: true })).toHaveClass(/\bactive\b/);

  // Record the windows the dashboard asks for when it comes back
  const windows = [];
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (WINDOWED.includes(u.pathname)) windows.push({ path: u.pathname, hours: u.searchParams.get('hours') });
  });

  // ... and returns to Dashboard
  await nav.getByRole('button', { name: 'Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  await expect(page.getByText('Active Devices')).toBeVisible();

  // Then: 1H is still the active range in the top bar
  await expect(topBar.getByRole('button', { name: '1H', exact: true })).toHaveClass(/\bactive\b/);
  for (const other of RANGES.filter((r) => r !== '1H')) {
    await expect(topBar.getByRole('button', { name: other, exact: true })).not.toHaveClass(/\bactive\b/);
  }

  // Then: the dashboard views load 1H data, not the default 24H
  await expect
    .poll(() => WINDOWED.filter((p) => !windows.some((w) => w.path === p)), { timeout: 10000 })
    .toEqual([]);
  expect(windows.filter((w) => w.hours !== '1')).toEqual([]);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_5');
});
