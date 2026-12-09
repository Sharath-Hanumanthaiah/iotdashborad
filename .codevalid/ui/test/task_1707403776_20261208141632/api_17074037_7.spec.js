import { test, expect, useMock } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

test('Filter logs by status', async ({ page, baseURL }) => {
  // Given: the table shows logs of every status
  await stubLiveServer(page, baseURL);
  await useMock('GET /api/telemetry', 'page_1');
  await page.goto('/');
  const table = page.getByRole('table');
  const statusCells = table.getByRole('rowgroup').nth(1).getByRole('row').locator('td:nth-child(7)');
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toBeVisible();

  // When: the user selects the Warning status
  await useMock('GET /api/telemetry', 'status_warning');
  const statusReq = page.waitForRequest((r) => r.url().includes('/api/telemetry') && /[?&]status=warning(&|$)/.test(r.url()));
  await page.getByRole('combobox').filter({ hasText: 'All Statuses' }).selectOption({ label: 'Warning' });
  await statusReq;

  // Then: only rows with the Warning status are listed
  await expect(table.getByRole('cell', { name: 'Warning Drill 1', exact: true })).toBeVisible();
  await expect(statusCells).toHaveCount(4);
  await expect(statusCells).toHaveText(Array(4).fill(/^\s*▲\s*Warning\s*$/));
  await expect(page.getByText('Page 1 of 1', { exact: true })).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_17074037_7');
});
