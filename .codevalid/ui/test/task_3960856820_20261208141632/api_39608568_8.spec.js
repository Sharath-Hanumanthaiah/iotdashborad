import fs from 'fs';
import { test, expect } from '../../helpers/codevalid-test.js';

// KPI pushes of the real-time server (mock/fixtures/ws-stream/kpi_metrics.json):
// Active Devices rises across the pushes (42 -> 49), Ingestion Rate falls (356 -> 283).
const { frames, interval_ms: intervalMs } = JSON.parse(fs.readFileSync(new URL('../../mock/fixtures/ws-stream/kpi_metrics.json', import.meta.url), 'utf8'));

// Trend icons MetricCard renders (react-icons io5): IoTrendingUpOutline / IoTrendingDownOutline.
const UP_ICON = 'svg path[d^="M352 144"]';
const DOWN_ICON = 'svg path[d^="M352 368"]';

test('Trend indicator shows percentage change and direction', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  // Given: the stream reports a rising metric (Active Devices) and a falling one (Ingestion Rate).
  // (The mock server has no WebSocket endpoint; this stub stands in for it and sends the fixture's pushes.)
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => {
    let i = 0;
    ws.send(JSON.stringify(frames[i++]));
    const timer = setInterval(() => {
      if (i >= frames.length) return clearInterval(timer);
      ws.send(JSON.stringify(frames[i++]));
    }, intervalMs);
    ws.onClose(() => clearInterval(timer));
  });
  const first = frames[0].data;
  const last = frames[frames.length - 1].data;
  expect(last.activeDevices).toBeGreaterThan(first.activeDevices);
  expect(last.ingestionRate).toBeLessThan(first.ingestionRate);

  // When: the user opens the Dashboard and waits for several pushes
  await page.goto('/');
  const cards = page.getByTestId('metric-card');
  const rising = cards.filter({ hasText: 'Active Devices' });
  const falling = cards.filter({ hasText: 'Ingestion Rate' });
  await expect(rising.getByText(String(last.activeDevices), { exact: true })).toBeVisible({ timeout: frames.length * intervalMs + 5000 });
  await expect(falling.getByText(String(last.ingestionRate), { exact: true })).toBeVisible();

  // Then: each card shows a percentage trend
  for (const card of [rising, falling]) {
    await expect(card.getByText(/^\d+(\.\d+)?%$/)).toBeVisible();
  }
  // ... pointing up for the rising metric and down for the falling one
  await expect(rising.locator(UP_ICON)).toHaveCount(1);
  await expect(rising.locator(DOWN_ICON)).toHaveCount(0);
  await expect(falling.locator(DOWN_ICON)).toHaveCount(1);
  await expect(falling.locator(UP_ICON)).toHaveCount(0);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_39608568_8');
});
