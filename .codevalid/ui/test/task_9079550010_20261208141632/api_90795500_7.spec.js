import { test, expect } from '../../helpers/codevalid-test.js';

test('Live indicator shows connected status', async ({ page, baseURL }) => {
  // Given: the real-time server is running and accepts the connection.
  // (The mock server has no WebSocket endpoint; this stub stands in for it, no messages sent.)
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});

  await page.goto('/');

  const topBar = page.getByRole('banner');
  await expect(topBar.getByText('LIVE', { exact: true })).toBeVisible();
  await expect(topBar.getByText('OFFLINE', { exact: true })).toHaveCount(0);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_7');
});
