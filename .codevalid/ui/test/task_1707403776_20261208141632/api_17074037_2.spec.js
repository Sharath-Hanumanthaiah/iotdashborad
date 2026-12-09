import { test, expect, useMock } from '../../helpers/codevalid-test.js';

// The mock server has no WebSocket endpoint: stand in for the live server so the socket opens.
async function stubLiveServer(page, baseURL) {
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, () => {});
}

test('Changing page returns the next set of records', async ({ page, baseURL }) => {
  // Given: the user is on page 1 of the telemetry table
  await stubLiveServer(page, baseURL);
  await useMock('GET /api/telemetry', 'page_1');
  await page.goto('/');
  const table = page.getByRole('table');
  const deviceIds = table.getByRole('rowgroup').nth(1).getByRole('row').locator('td:nth-child(3)');
  await expect(page.getByText('Page 1 of 2', { exact: true })).toBeVisible();
  await expect(deviceIds).toHaveCount(5);
  const page1Ids = await deviceIds.allInnerTexts();

  // When: the user clicks Next page
  await useMock('GET /api/telemetry', 'page_2');
  const nextReq = page.waitForRequest((r) => r.url().includes('/api/telemetry') && /[?&]page=2(&|$)/.test(r.url()));
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await nextReq;

  // Then: a different set of rows appears, none repeated from page 1, still in the list view
  await expect(page.getByText('Page 2 of 2', { exact: true })).toBeVisible();
  await expect(table.getByRole('cell', { name: 'Archived Lathe 1', exact: true })).toBeVisible();
  await expect(deviceIds).toHaveCount(5);
  const page2Ids = await deviceIds.allInnerTexts();
  for (const id of page2Ids) expect(page1Ids).not.toContain(id);
  await expect(page.getByRole('heading', { name: 'Telemetry Logs' })).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_17074037_2');
});
