import { test, expect, useMock } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

test('Filter logs by region', async ({ page, baseURL }) => {
  // Given: the table shows logs from every region
  await stubLiveServer(page, baseURL);
  await useMock('GET /api/telemetry', 'page_1');
  await page.goto('/');
  const table = page.getByRole('table');
  const locationCells = table.getByRole('rowgroup').nth(1).getByRole('row').locator('td:nth-child(6)');
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toBeVisible();

  // When: the user selects the Welding (Floor B) region
  await useMock('GET /api/telemetry', 'region_floor_b');
  const regionReq = page.waitForRequest((r) => r.url().includes('/api/telemetry') && /[?&]region=floor-b(&|$)/.test(r.url()));
  await page.getByRole('combobox').filter({ hasText: 'All Locations' }).selectOption({ label: 'Floor B - Welding' });
  await regionReq;

  // Then: only rows from Floor B - Welding are listed
  await expect(table.getByRole('cell', { name: 'Welding Robot 1', exact: true })).toBeVisible();
  await expect(locationCells).toHaveCount(4);
  await expect(locationCells).toHaveText(Array(4).fill('Floor B - Welding'));
  await expect(page.getByText('Page 1 of 1', { exact: true })).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_17074037_8');
});
