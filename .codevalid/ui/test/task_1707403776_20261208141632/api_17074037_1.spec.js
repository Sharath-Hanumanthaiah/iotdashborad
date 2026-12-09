import { test, expect, useMock } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

test('Open table loads first page of historical and real-time logs', async ({ page, baseURL }) => {
  // Given: the telemetry API's first page holds historical and recent (live) records, 2 pages in total
  await stubLiveServer(page, baseURL);
  await useMock('GET /api/telemetry', 'page_1');

  // When: the user opens the Dashboard and scrolls to the telemetry table
  const firstPage = page.waitForRequest((r) => r.url().includes('/api/telemetry') && /[?&]page=1(&|$)/.test(r.url()));
  await page.goto('/');
  await firstPage;
  const heading = page.getByRole('heading', { name: 'Telemetry Logs' });
  await heading.scrollIntoViewIfNeeded();
  const table = page.getByRole('table');
  const rows = table.getByRole('rowgroup').nth(1).getByRole('row');

  // Then: the first page of historical and live records is listed
  await expect(rows).toHaveCount(5);
  for (const name of ['Historical Press 1', 'Historical Press 2', 'Historical Press 3', 'Live Conveyor 1', 'Live Conveyor 2']) {
    await expect(table.getByRole('cell', { name, exact: true })).toBeVisible();
  }
  // ...with pagination controls and a page indicator
  await expect(page.getByText('Page 1 of 2', { exact: true })).toBeVisible();
  await expect(page.getByText('Showing 5 of 10 records')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_17074037_1');
});
