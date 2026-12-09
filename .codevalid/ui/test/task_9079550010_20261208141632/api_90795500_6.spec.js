import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

// Every data view on the dashboard and the endpoint it loads from
const VIEWS = [
  '/api/metrics',
  '/api/metrics/sparkline',
  '/api/charts/timeseries',
  '/api/charts/messages',
  '/api/charts/health',
  '/api/charts/heatmap',
  '/api/charts/scatter',
  '/api/telemetry',
];

test('Changing the time range updates all data views', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const topBar = page.getByRole('banner');
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();

  // Given: 24H is active
  await expect(topBar.getByRole('button', { name: '24H', exact: true })).toHaveClass(/\bactive\b/);

  const after = [];
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (VIEWS.includes(u.pathname)) after.push(u);
  });

  // When: the user selects 30D (720 hours)
  await topBar.getByRole('button', { name: '30D', exact: true }).click();
  await expect(topBar.getByRole('button', { name: '30D', exact: true })).toHaveClass(/\bactive\b/);
  await expect(topBar.getByRole('button', { name: '24H', exact: true })).not.toHaveClass(/\bactive\b/);

  // Then: no view reloads with the 24H window
  // and the time-windowed charts and cards load the 30D window
  for (const p of ['/api/metrics/sparkline', '/api/charts/timeseries', '/api/charts/messages']) {
    await expect
      .poll(() => after.some((u) => u.pathname === p && u.searchParams.get('hours') === '720'), {
        message: `${p} loads the 30D window`,
        timeout: 5000,
      })
      .toBe(true);
  }
  expect(after.filter((u) => u.searchParams.get('hours') === '24').map((u) => u.href)).toEqual([]);

  // Every card, chart and the table refresh after the change
  await expect
    .poll(() => VIEWS.filter((p) => !after.some((u) => u.pathname === p)), {
      message: 'data views that did not refresh after selecting 30D',
      timeout: 5000,
    })
    .toEqual([]);
  await expect(page.getByText('Active Devices')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_6');
});
