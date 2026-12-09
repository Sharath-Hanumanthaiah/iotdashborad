import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

// 30D in the app's time-range value (hours) and label
const WINDOW = { hours: '720', label: '30D' };

// Every data view on the dashboard and the request that feeds it
const VIEWS = {
  'metric cards': '/api/metrics',
  'metric card sparklines': '/api/metrics/sparkline',
  'Environmental Metrics chart': '/api/charts/timeseries',
  'Message Throughput chart': '/api/charts/messages',
  'Device Utilization Heatmap': '/api/charts/heatmap',
  'Battery vs. Signal Strength chart': '/api/charts/scatter',
  'Fleet Health chart': '/api/charts/health',
  'Telemetry Logs table': '/api/telemetry',
};
// Views whose data is a time window: their request must name the 30D window
const WINDOWED = ['metric card sparklines', 'Environmental Metrics chart', 'Message Throughput chart', 'Telemetry Logs table'];

function windowOf(url) {
  const p = new URL(url).searchParams;
  return p.get('hours') ?? p.get('timeRange') ?? p.get('range');
}

test('Changing the time range updates all data views', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const topBar = page.getByRole('banner');
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();
  await expect(page.getByText('Active Devices')).toBeVisible();

  // Given: the dashboard shows 24H
  await expect(topBar.getByRole('button', { name: '24H', exact: true })).toHaveClass(/\bactive\b/);

  const refreshed = {};
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    for (const [view, p] of Object.entries(VIEWS)) {
      if (path === p) (refreshed[view] = refreshed[view] || []).push(windowOf(req.url()));
    }
  });

  // When: the user selects 30D
  await topBar.getByRole('button', { name: '30D', exact: true }).click();
  await expect(topBar.getByRole('button', { name: '30D', exact: true })).toHaveClass(/\bactive\b/);
  await expect(topBar.getByRole('button', { name: '24H', exact: true })).not.toHaveClass(/\bactive\b/);

  // Then: every card, chart and the table refreshes
  await expect
    .poll(() => Object.keys(VIEWS).filter((v) => !refreshed[v]), {
      message: 'data views that did not refresh after selecting 30D',
      timeout: 10000,
    })
    .toEqual([]);
  // ... to the 30D window, and none keeps the 24H window
  for (const view of WINDOWED) {
    expect(refreshed[view], `${view} loads the 30D window`).toContainEqual(expect.stringMatching(new RegExp(`^(${WINDOW.hours}|${WINDOW.label})$`)));
  }
  for (const [view, wins] of Object.entries(refreshed)) {
    expect(wins.filter((w) => w === '24' || w === '24H'), `${view} still asks for 24H`).toEqual([]);
  }
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_6');
});
