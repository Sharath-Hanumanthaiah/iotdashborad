import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

const RANGES = ['1H', '6H', '24H', '7D', '30D'];
// 7D in the app's time-range value (hours) and label
const WINDOW = { hours: '168', label: '7D' };

// A data request carries the 7-day window when one of its time-window parameters says so.
function usesWindow(url, path) {
  const u = new URL(url);
  if (u.pathname !== path) return false;
  const p = u.searchParams;
  return p.get('hours') === WINDOW.hours || p.get('range') === WINDOW.label
    || p.get('timeRange') === WINDOW.hours || p.get('timeRange') === WINDOW.label;
}

test('User selects a global time range', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const topBar = page.getByRole('banner');
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();
  await expect(page.getByText('Active Devices')).toBeVisible();

  // The data views must ask their data for the 7-day window once 7D is chosen
  const views = {
    'metric card sparklines': '/api/metrics/sparkline',
    'Environmental Metrics chart': '/api/charts/timeseries',
    'Message Throughput chart': '/api/charts/messages',
    'Telemetry Logs table': '/api/telemetry',
  };
  const seen = {};
  page.on('request', (req) => {
    for (const [view, path] of Object.entries(views)) {
      if (usesWindow(req.url(), path)) seen[view] = true;
    }
  });

  // When: the user clicks 7D in the time range control
  await topBar.getByRole('button', { name: '7D', exact: true }).click();

  // Then: 7D is highlighted as the active range, and only 7D
  await expect(topBar.getByRole('button', { name: '7D', exact: true })).toHaveClass(/\bactive\b/);
  for (const other of RANGES.filter((r) => r !== '7D')) {
    await expect(topBar.getByRole('button', { name: other, exact: true })).not.toHaveClass(/\bactive\b/);
  }

  // Then: the charts and the table show data for the 7-day window
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
  await expect
    .poll(() => Object.keys(views).filter((v) => !seen[v]), {
      message: 'data views that did not load the 7D window',
      timeout: 10000,
    })
    .toEqual([]);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_3');
});
