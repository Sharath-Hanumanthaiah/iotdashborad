import { test, expect, useMock } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

test('Search query filters logs to matching records', async ({ page, baseURL }) => {
  // Given: the table shows unfiltered logs
  await stubLiveServer(page, baseURL);
  await useMock('GET /api/telemetry', 'page_1');
  await page.goto('/');
  const table = page.getByRole('table');
  const rows = table.getByRole('rowgroup').nth(1).getByRole('row');
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toBeVisible();

  // When: the user types a search term
  await useMock('GET /api/telemetry', 'search_match');
  const searchReq = page.waitForRequest((r) => r.url().includes('/api/telemetry') && /[?&]search=Compressor(&|$)/.test(r.url()));
  await page.getByPlaceholder('Search by ID, name, or message...').fill('Compressor');
  await searchReq;

  // Then: only matching rows are shown, still paginated, in the list view
  await expect(rows).toHaveCount(3);
  for (let i = 0; i < 3; i++) await expect(rows.nth(i)).toContainText('Compressor');
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toHaveCount(0);
  await expect(page.getByText('Page 1 of 1', { exact: true })).toBeVisible();
  await expect(page.getByText('Showing 3 of 3 records')).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_17074037_4');
});
