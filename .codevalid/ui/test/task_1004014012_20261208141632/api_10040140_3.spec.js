import { test, expect } from '../../helpers/codevalid-test.js';

// GET /api/charts/scatter default fixture: Device-008 (DEV-008) at battery 30 %, RSSI -85 dBm.
// GET /api/devices/DEV-008/profile default fixture: its profile.
test('Scatter plot point opens Device Profile for that device', async ({ page }) => {
  await page.goto('/');
  const chart = page.locator('.chart-card').filter({ hasText: 'Battery vs. Signal Strength' }).locator('[_echarts_instance_]');
  await chart.scrollIntoViewIfNeeded();
  await expect(chart.locator('canvas').first()).toBeVisible();

  // Pixel of the (30, -85) point in the 562x244 chart (Desktop Chrome viewport)
  await chart.hover({ position: { x: 204, y: 174 } });
  await chart.click({ position: { x: 204, y: 174 } });

  const modal = page.locator('.modal-content');
  await expect(modal.getByRole('heading', { name: /Device-008/ })).toBeVisible();
  await expect(modal).toContainText('DEV-008 • Edge Gateway');
  await expect(modal).toContainText('Hardware Specs');
  await expect(modal).toContainText(/Model:\s*EDG-900/);
  await expect(modal).toContainText(/Firmware:\s*v3\.2\.7/);
  await expect(modal).toContainText(/IP Address:\s*10\.20\.2\.108/);
  await expect(modal).toContainText(/Location:\s*Floor B - Welding/);
  await expect(modal).toContainText('Health & Connectivity');
  await expect(modal).toContainText(/30%\s*Battery/i);
  await expect(modal).toContainText(/-85 dBm\s*Signal Strength/i);
  await expect(modal).toContainText('Configuration');
  const json = modal.locator('pre.json-viewer');
  await expect(json).toContainText('"reportingInterval": 10');
  await expect(json).toContainText('"mqttTopic": "factory/floor-b/edge/008"');

  console.log('CODEVALID_TEST_ASSERTION_OK:api_10040140_3');
});
