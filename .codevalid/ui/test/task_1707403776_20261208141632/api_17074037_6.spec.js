import { test, expect, useMock } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

test('Filter logs by device type', async ({ page, baseURL }) => {
  // Given: the table shows logs of all device types
  await stubLiveServer(page, baseURL);
  await useMock('GET /api/telemetry', 'page_1');
  await page.goto('/');
  const table = page.getByRole('table');
  const rows = table.getByRole('rowgroup').nth(1).getByRole('row');
  const typeCells = rows.locator('td:nth-child(5)');
  await expect(table.getByRole('cell', { name: 'Historical Press 1', exact: true })).toBeVisible();

  // When: the user selects device type Power Meter
  await useMock('GET /api/telemetry', 'power_meter_page_1');
  const typeReq = page.waitForRequest((r) => r.url().includes('/api/telemetry') && /[?&]type=Power%20Meter(&|$)/.test(r.url()));
  const typeSelect = page.getByRole('combobox').filter({ hasText: 'All Types' });
  await typeSelect.selectOption({ label: 'Power Meter' });
  await typeReq;

  // Then: every row on page 1 is from a Power Meter device
  await expect(table.getByRole('cell', { name: 'Power Meter Bay A 1', exact: true })).toBeVisible();
  await expect(page.getByText('Page 1 of 2', { exact: true })).toBeVisible();
  await expect(typeCells).toHaveCount(4);
  await expect(typeCells).toHaveText(Array(4).fill('Power Meter'));

  // ...and on page 2, with the filter kept
  await useMock('GET /api/telemetry', 'power_meter_page_2');
  const nextReq = page.waitForRequest((r) => r.url().includes('/api/telemetry') && /[?&]page=2(&|$)/.test(r.url()) && /[?&]type=Power%20Meter(&|$)/.test(r.url()));
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await nextReq;
  await expect(page.getByText('Page 2 of 2', { exact: true })).toBeVisible();
  await expect(table.getByRole('cell', { name: 'Power Meter Bay B 1', exact: true })).toBeVisible();
  await expect(typeCells).toHaveCount(4);
  await expect(typeCells).toHaveText(Array(4).fill('Power Meter'));

  console.log('CODEVALID_TEST_ASSERTION_OK:api_17074037_6');
});
