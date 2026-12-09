import { test, expect } from '../../helpers/codevalid-test.js';

test('Client reconnects automatically after a disconnect', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  // Given: a real-time server the test can stop and restart.
  // (The mock server has no WebSocket endpoint; this stub stands in for it, no messages sent.)
  const appHost = new URL(baseURL).host;
  const sockets = [];
  let serverUp = true;
  let attemptsWhileUp = 0;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => {
    if (!serverUp) {
      ws.close({ code: 1011, reason: 'server down' });
      return;
    }
    attemptsWhileUp += 1;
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

  // And the server restarts; the user does nothing
  const before = attemptsWhileUp;
  serverUp = true;

  // Then: the client reconnects by itself and the indicator is live again
  await expect(topBar.getByText('LIVE', { exact: true })).toBeVisible({ timeout: 20000 });
  await expect(topBar.getByText('OFFLINE', { exact: true })).toHaveCount(0);
  expect(attemptsWhileUp).toBeGreaterThan(before);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_9');
});
