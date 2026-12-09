import fs from 'fs';
import { test, expect, useMock } from '../../helpers/codevalid-test.js';

// Telemetry batch the real-time server pushes (mock/fixtures/ws-stream/live_telemetry.json).
const { frames } = JSON.parse(fs.readFileSync(new URL('../../mock/fixtures/ws-stream/live_telemetry.json', import.meta.url), 'utf8'));

test('Live telemetry appears without reloading', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  // Given: the table is open on its historical page; the live server is connected
  // (the mock server has no WebSocket endpoint; this stub stands in for it)
  let liveSocket;
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => { liveSocket = ws; });
  await useMock('GET /api/telemetry', 'page_1');
  await page.goto('/');
  const table = page.getByRole('table');
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toBeVisible();
  await expect.poll(() => Boolean(liveSocket)).toBe(true);
  await page.evaluate(() => { window.__cvNoReload = true; });

  // When: new telemetry events are produced and pushed over the socket
  for (const frame of frames) liveSocket.send(JSON.stringify(frame));

  // Then: the new live rows appear in the table, without a page reload
  for (const row of frames[0].data) {
    await expect(table.getByRole('cell', { name: row.deviceName, exact: true })).toBeVisible({ timeout: 10000 });
  }
  expect(await page.evaluate(() => window.__cvNoReload)).toBe(true);
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_17074037_3');
});
