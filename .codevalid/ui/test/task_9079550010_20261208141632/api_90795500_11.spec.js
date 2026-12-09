import { test, expect } from '../../helpers/codevalid-test.js';

test('Connection status is consistent across modules', async ({ page, baseURL }) => {
  test.setTimeout(60000);
  // Given: a real-time server the test can stop and restart.
  // (The mock server has no WebSocket endpoint; this stub stands in for it, no messages sent.)
  const appHost = new URL(baseURL).host;
  const sockets = [];
  let serverUp = true;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => {
    if (!serverUp) {
      ws.close({ code: 1011, reason: 'server down' });
      return;
    }
    sockets.push(ws);
  });

  await page.goto('/');
  const topBar = page.getByRole('banner');
  const nav = page.getByRole('navigation');
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();
  await expect(topBar.getByText('LIVE', { exact: true })).toBeVisible();

  // When: the server stops while the user is on Dashboard
  serverUp = false;
  for (const ws of sockets.splice(0)) {
    await ws.close({ code: 1001, reason: 'server stopped' });
  }
  await expect(topBar.getByText('OFFLINE', { exact: true })).toBeVisible();

  // And the user navigates to Alerts
  await nav.getByRole('button', { name: 'Alerts' }).click();
  await expect(page.getByRole('heading', { name: 'Alerts & Notifications' })).toBeVisible();

  // Then: Alerts shows the same disconnected status
  await expect(topBar.getByText('OFFLINE', { exact: true })).toBeVisible();
  await expect(topBar.getByText('LIVE', { exact: true })).toHaveCount(0);

  // When: the server restarts
  serverUp = true;

  // Then: the indicator on Alerts switches to connected
  await expect(topBar.getByText('LIVE', { exact: true })).toBeVisible({ timeout: 20000 });
  await expect(topBar.getByText('OFFLINE', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Alerts & Notifications' })).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_11');
});
