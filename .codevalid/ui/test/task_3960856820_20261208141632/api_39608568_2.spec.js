import fs from 'fs';
import { test, expect } from '../../helpers/codevalid-test.js';

// KPI pushes of the real-time server (mock/fixtures/ws-stream/kpi_metrics.json). First push: 42 of 50 online.
const { frames } = JSON.parse(fs.readFileSync(new URL('../../mock/fixtures/ws-stream/kpi_metrics.json', import.meta.url), 'utf8'));

test('Active Devices shows online count against total', async ({ page, baseURL }) => {
  // Given: the stream reports a fleet where some devices are online and some are not.
  // (The mock server has no WebSocket endpoint; this stub stands in for it and sends the first push.)
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => {
    ws.send(JSON.stringify(frames[0]));
  });
  const { activeDevices, totalDevices } = frames[0].data;

  // When: the user opens the Dashboard
  await page.goto('/');
  const card = page.getByTestId('metric-card').filter({ hasText: 'Active Devices' });

  // Then: the card shows online / total, e.g. 42 / 50
  await expect(card.getByText(String(activeDevices), { exact: true })).toBeVisible();
  await expect(card.getByText(`/ ${totalDevices}`, { exact: true })).toBeVisible();
  const shown = (await card.innerText()).replace(/\s+/g, ' ');
  const m = shown.match(/(\d+) \/ (\d+)/);
  expect(m, `"online / total" in: ${shown}`).not.toBeNull();
  expect(Number(m[1])).toBe(activeDevices);
  expect(Number(m[2])).toBe(totalDevices);
  expect(Number(m[1])).toBeLessThanOrEqual(Number(m[2]));

  console.log('CODEVALID_TEST_ASSERTION_OK:api_39608568_2');
});
