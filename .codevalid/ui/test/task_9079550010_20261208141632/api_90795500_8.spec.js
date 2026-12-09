import { test, expect } from '../../helpers/codevalid-test.js';

test('Indicator updates when the server disconnects', async ({ page, baseURL }) => {
  // Given: a real-time server the test can stop.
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

  // When: the real-time server stops and closes its connections
  serverUp = false;
  for (const ws of sockets) {
    await ws.close({ code: 1001, reason: 'server stopped' });
  }

  // Then: the indicator shows the disconnected state
  await expect(topBar.getByText('OFFLINE', { exact: true })).toBeVisible();
  await expect(topBar.getByText('LIVE', { exact: true })).toHaveCount(0);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_8');
});
