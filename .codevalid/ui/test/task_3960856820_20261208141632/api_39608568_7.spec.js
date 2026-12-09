import fs from 'fs';
import { test, expect } from '../../helpers/codevalid-test.js';

// KPI pushes of the real-time server (mock/fixtures/ws-stream/kpi_metrics.json): every value differs
// from the previous push; the server pushes every interval_ms (2 s).
const { frames, interval_ms: intervalMs } = JSON.parse(fs.readFileSync(new URL('../../mock/fixtures/ws-stream/kpi_metrics.json', import.meta.url), 'utf8'));
const TITLES = ['Active Devices', 'Success Rate', 'Critical Failures', 'Ingestion Rate'];

test('Each card shows a sparkline of its recent values', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  // Given: the real-time server pushes KPI metrics every 2 s; the test sends the next push when it asks.
  // (The mock server has no WebSocket endpoint; this stub stands in for it.)
  const appHost = new URL(baseURL).host;
  let socket = null;
  let next = 0;
  const push = async () => { socket.send(JSON.stringify(frames[next++])); };
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => { socket = ws; });

  // When: the user opens the Dashboard and several pushes arrive
  await page.goto('/');
  await expect(page.getByRole('banner').getByText('LIVE', { exact: true })).toBeVisible();
  const cards = page.getByTestId('metric-card');
  for (let k = 0; k < 3; k++) {
    await push();
    await expect(cards.filter({ hasText: 'Active Devices' }).getByText(String(frames[next - 1].data.activeDevices), { exact: true })).toBeVisible({ timeout: intervalMs + 1000 });
  }

  // Then: each of the four cards shows a sparkline (a canvas chart)
  const sparklines = {};
  for (const title of TITLES) {
    sparklines[title] = cards.filter({ hasText: title }).locator('canvas');
    await expect(sparklines[title]).toHaveCount(1);
    await expect(sparklines[title]).toBeVisible();
  }
  const draw = async () => {
    const out = {};
    for (const title of TITLES) out[title] = await sparklines[title].evaluate((c) => c.toDataURL());
    return out;
  };
  // let the chart finish drawing the current values
  await page.waitForTimeout(500);
  const before = await draw();

  // ... and it extends with the latest value when a new push arrives
  await push();
  const latest = frames[next - 1].data;
  await expect(cards.filter({ hasText: 'Ingestion Rate' }).getByText(String(latest.ingestionRate), { exact: true })).toBeVisible({ timeout: intervalMs + 1000 });
  for (const title of TITLES) {
    await expect
      .poll(() => sparklines[title].evaluate((c) => c.toDataURL()), {
        message: `${title} sparkline redraws with the new push`,
        timeout: 5000,
      })
      .not.toBe(before[title]);
  }

  console.log('CODEVALID_TEST_ASSERTION_OK:api_39608568_7');
});
