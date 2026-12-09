import fs from 'fs';
import { test, expect } from '../../helpers/codevalid-test.js';

// KPI pushes of the real-time server (mock/fixtures/ws-stream/kpi_metrics.json).
const { frames } = JSON.parse(fs.readFileSync(new URL('../../mock/fixtures/ws-stream/kpi_metrics.json', import.meta.url), 'utf8'));

test('Dashboard shows four KPI cards with live values', async ({ page, baseURL }) => {
  // Given: the real-time server accepts the connection and pushes its KPI metrics.
  // (The mock server has no WebSocket endpoint; this stub stands in for it and sends the first push.)
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => {
    ws.send(JSON.stringify(frames[0]));
  });

  // When: the user opens the Dashboard and the stream connects
  await page.goto('/');
  await expect(page.getByRole('banner').getByText('LIVE', { exact: true })).toBeVisible();

  // Then: four cards, each with the current value from the stream
  const cards = page.getByTestId('metric-card');
  await expect(cards).toHaveCount(4);
  const kpi = frames[0].data;
  const active = cards.filter({ hasText: 'Active Devices' });
  const success = cards.filter({ hasText: 'Success Rate' });
  const failures = cards.filter({ hasText: 'Critical Failures' });
  const ingestion = cards.filter({ hasText: 'Ingestion Rate' });
  await expect(active.getByText(String(kpi.activeDevices), { exact: true })).toBeVisible();
  await expect(success.getByText(`${kpi.successRate.toFixed(1)}%`, { exact: true })).toBeVisible();
  await expect(failures.getByText(String(kpi.criticalFailures), { exact: true })).toBeVisible();
  await expect(ingestion.getByText(String(kpi.ingestionRate), { exact: true })).toBeVisible();

  console.log('CODEVALID_TEST_ASSERTION_OK:api_39608568_1');
});
