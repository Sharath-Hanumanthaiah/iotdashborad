import fs from 'fs';
import { test, expect } from '../../helpers/codevalid-test.js';

// KPI pushes of the real-time server (mock/fixtures/ws-stream/kpi_metrics.json). First push: 96.4% succeeded.
const { frames } = JSON.parse(fs.readFileSync(new URL('../../mock/fixtures/ws-stream/kpi_metrics.json', import.meta.url), 'utf8'));

test('Success Rate shows share of successful transmissions as a percentage', async ({ page, baseURL }) => {
  // Given: the stream reports transmissions, some succeeded and some failed.
  // (The mock server has no WebSocket endpoint; this stub stands in for it and sends the first push.)
  const appHost = new URL(baseURL).host;
  await page.routeWebSocket((url) => url.host !== appHost, (ws) => {
    ws.send(JSON.stringify(frames[0]));
  });
  const { successRate } = frames[0].data;

  // When: the user opens the Dashboard
  await page.goto('/');
  const card = page.getByTestId('metric-card').filter({ hasText: 'Success Rate' });

  // Then: a value between 0 and 100 followed by %
  const value = card.getByText(/^\d+(\.\d+)?%$/).first();
  await expect(value).toHaveText(`${successRate.toFixed(1)}%`);
  const pct = parseFloat(await value.innerText());
  expect(pct).toBeGreaterThanOrEqual(0);
  expect(pct).toBeLessThanOrEqual(100);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_39608568_3');
});
