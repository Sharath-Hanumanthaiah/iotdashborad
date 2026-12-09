import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

// 7D = 168 hours (src/utils/constants.js TIME_RANGES)
const isWindowed = (req, path, hours) => {
  const u = new URL(req.url());
  return u.pathname === path && u.searchParams.get('hours') === String(hours);
};

test('User selects a global time range', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const topBar = page.getByRole('banner');
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();
  await expect(topBar.getByRole('button', { name: '24H', exact: true })).toHaveClass(/\bactive\b/);

  // Every request the dashboard makes after the user picks 7D
  const after = [];
  page.on('request', (req) => after.push(req));

  // When: the user clicks 7D
  const timeseries7d = page.waitForRequest((r) => isWindowed(r, '/api/charts/timeseries', 168));
  const messages7d = page.waitForRequest((r) => isWindowed(r, '/api/charts/messages', 168));
  const sparkline7d = page.waitForRequest((r) => isWindowed(r, '/api/metrics/sparkline', 168));
  await topBar.getByRole('button', { name: '7D', exact: true }).click();

  // Then: 7D is the active range, and only 7D
  await expect(topBar.getByRole('button', { name: '7D', exact: true })).toHaveClass(/\bactive\b/);
  for (const other of ['1H', '6H', '24H', '30D']) {
    await expect(topBar.getByRole('button', { name: other, exact: true })).not.toHaveClass(/\bactive\b/);
  }

  // The charts load the 7-day window
  await timeseries7d;
  await messages7d;
  await sparkline7d;
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Message Throughput' })).toBeVisible();

  // The telemetry table loads data for the 7-day window too
  await expect
    .poll(
      () => after.some((r) => {
        const u = new URL(r.url());
        return u.pathname === '/api/telemetry' && [...u.searchParams.values()].some((v) => /^(168|7d)$/i.test(v));
      }),
      { message: 'the telemetry table requests data for the 7D window', timeout: 5000 },
    )
    .toBe(true);
  await expect(page.getByRole('table')).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_3');
});
