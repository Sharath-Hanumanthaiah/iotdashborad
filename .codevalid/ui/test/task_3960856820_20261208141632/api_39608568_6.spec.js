import fs from 'fs';
import { test, expect } from '../../helpers/codevalid-test.js';

// KPI pushes of the real-time server (mock/fixtures/ws-stream/kpi_metrics.json): every value differs
// from the previous push; the server pushes every interval_ms (2 s).
const { frames, interval_ms: intervalMs } = JSON.parse(fs.readFileSync(new URL('../../mock/fixtures/ws-stream/kpi_metrics.json', import.meta.url), 'utf8'));

test('Card values change when a new KPI push arrives', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  // Given: the real-time server pushes a new batch of KPI metrics every 2 s.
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

  // When: the user opens the Dashboard and watches the cards without reloading
  let loads = 0;
  page.on('load', () => { loads += 1; });
  await page.goto('/');
  const cards = page.getByTestId('metric-card');
  const active = cards.filter({ hasText: 'Active Devices' });
  const success = cards.filter({ hasText: 'Success Rate' });
  const failures = cards.filter({ hasText: 'Critical Failures' });
  const ingestion = cards.filter({ hasText: 'Ingestion Rate' });

  // Then: each card follows every push, about every 2 seconds
  const seenAt = [];
  for (const { data } of frames.slice(0, 4)) {
    await expect(active.getByText(String(data.activeDevices), { exact: true })).toBeVisible({ timeout: 5000 });
    await expect(success.getByText(`${data.successRate.toFixed(1)}%`, { exact: true })).toBeVisible({ timeout: 1000 });
    await expect(failures.getByText(String(data.criticalFailures), { exact: true })).toBeVisible({ timeout: 1000 });
    await expect(ingestion.getByText(String(data.ingestionRate), { exact: true })).toBeVisible({ timeout: 1000 });
    seenAt.push(Date.now());
  }
  for (let k = 1; k < seenAt.length; k++) {
    expect(seenAt[k] - seenAt[k - 1]).toBeLessThan(intervalMs + 2000);
  }
  expect(loads).toBe(1);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_39608568_6');
});
