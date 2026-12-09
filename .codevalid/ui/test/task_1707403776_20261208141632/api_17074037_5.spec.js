import { test, expect, useMock } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

test('Search with no matches returns an empty result', async ({ page, baseURL }) => {
  // Given: the table shows unfiltered logs
  await stubLiveServer(page, baseURL);
  await useMock('GET /api/telemetry', 'page_1');
  await page.goto('/');
  const table = page.getByRole('table');
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toBeVisible();

  // When: the user types text that matches no log
  await useMock('GET /api/telemetry', 'empty');
  const searchReq = page.waitForRequest((r) => r.url().includes('/api/telemetry') && /[?&]search=zzz-no-such-log(&|$)/.test(r.url()));
  await page.getByPlaceholder('Search by ID, name, or message...').fill('zzz-no-such-log');
  await searchReq;

  // Then: an empty-result state instead of the unfiltered logs
  await expect(table.getByText('No telemetry logs found for the current filters.')).toBeVisible();
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toHaveCount(0);
  await expect(page.getByText('Showing 0 of 0 records')).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_17074037_5');
});
