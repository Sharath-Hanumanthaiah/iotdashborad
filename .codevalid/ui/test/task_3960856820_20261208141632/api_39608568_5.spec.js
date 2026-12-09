import fs from 'fs';
import { test, expect } from '../../helpers/codevalid-test.js';

// KPI pushes of the real-time server (mock/fixtures/ws-stream/kpi_metrics.json). First push: 356 msg/s.
const { frames } = JSON.parse(fs.readFileSync(new URL('../../mock/fixtures/ws-stream/kpi_metrics.json', import.meta.url), 'utf8'));

test('Ingestion Rate shows current throughput in messages per second', async ({ page, baseURL }) => {
  // Given: the stream reports the current processing throughput.
  // (The mock server has no WebSocket endpoint; this stub stands in for it and sends the first push.)
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => {
    ws.send(JSON.stringify(frames[0]));
  });
  const { ingestionRate } = frames[0].data;

  // When: the user opens the Dashboard
  await page.goto('/');
  const card = page.getByTestId('metric-card').filter({ hasText: 'Ingestion Rate' });

  // Then: a numeric value in msg/s
  await expect(card.getByText(String(ingestionRate), { exact: true })).toBeVisible();
  await expect(card.getByText('msg/s', { exact: true })).toBeVisible();
  await expect(card).toContainText(new RegExp(`${ingestionRate}\\s*msg/s`));

  console.log('CODEVALID_TEST_ASSERTION_OK:api_39608568_5');
});
