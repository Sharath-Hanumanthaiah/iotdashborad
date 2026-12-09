import { test, expect } from '../../helpers/codevalid-test.js';

test('Client reconnects automatically after a disconnect', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  // Given: a real-time server the test can stop and restart.
  // (The mock server has no WebSocket endpoint; this stub stands in for it, no messages sent.)
  const appHost = new URL(baseURL).host;
  const sockets = [];
  let serverUp = true;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => {
    if (!serverUp) {
      ws.close({ code: 1011, reason: 'server stopped' });
      return;
    }
    sockets.push(ws);
  });

  await page.goto('/');
  const topBar = page.getByRole('banner');
  await expect(topBar.getByText('LIVE', { exact: true })).toBeVisible();

  // When: the server stops
  serverUp = false;
  for (const ws of sockets.splice(0)) {
    await ws.close({ code: 1001, reason: 'server stopped' });
  }
  await expect(topBar.getByText('OFFLINE', { exact: true })).toBeVisible();

  // ... and comes back; the user does nothing
  serverUp = true;

  // Then: the client reconnects on its own and the indicator shows connected again
  await expect(topBar.getByText('LIVE', { exact: true })).toBeVisible({ timeout: 35000 });
  await expect(topBar.getByText('OFFLINE', { exact: true })).toHaveCount(0);
  expect(sockets.length).toBeGreaterThan(0);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_9');
});
