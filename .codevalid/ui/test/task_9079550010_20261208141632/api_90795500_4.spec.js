import { test, expect } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

const RANGES = ['1H', '6H', '24H', '7D', '30D'];

test('Only the five defined time ranges are offered', async ({ page, baseURL }) => {
  await stubLiveServer(page, baseURL);
  await page.goto('/');
  const topBar = page.getByRole('banner');
  // The time range control: the buttons whose label is a time window
  const options = topBar.getByRole('button').filter({ hasText: /^\s*\d+\s*[HDhd]\s*$/ });

  await expect(options).toHaveCount(5);
  await expect(options).toHaveText(RANGES);

  for (const label of RANGES) {
    await topBar.getByRole('button', { name: label, exact: true }).click();
    await expect(topBar.getByRole('button', { name: label, exact: true })).toHaveClass(/\bactive\b/);
    for (const other of RANGES.filter((r) => r !== label)) {
      await expect(topBar.getByRole('button', { name: other, exact: true })).not.toHaveClass(/\bactive\b/);
    }
  }

  console.log('CODEVALID_TEST_ASSERTION_OK:api_90795500_4');
});
