import { test, expect } from '../../helpers/codevalid-test.js';

// Heatmap rows (category y axis, bottom to top): Assembly, Welding, Painting, Packaging.
// GET /api/regions/floor-b/devices and GET /api/devices/WLD-B-002/profile default fixtures.
test('Region device list entry opens Device Profile', async ({ page }) => {
  await page.goto('/');
  const heatmap = page.locator('.chart-card').filter({ hasText: 'Device Utilization Heatmap' }).locator('[_echarts_instance_]');
  await heatmap.scrollIntoViewIfNeeded();
  await expect(heatmap.locator('canvas').first()).toBeVisible();
  await heatmap.hover({ position: { x: 172, y: 134 } });
  await heatmap.click({ position: { x: 172, y: 134 } });

  const modal = page.locator('.modal-content');
  await expect(modal.getByRole('heading', { name: 'Welding' })).toBeVisible();
  const row = modal.getByRole('row').filter({ hasText: 'WLD-B-002' });
  await expect(row).toBeVisible();
  await row.click();

  await expect(modal.getByRole('heading', { name: /Welder Power B2/ })).toBeVisible();
  await expect(modal).toContainText('WLD-B-002 • Power Meter');
  await expect(modal).toContainText(/Model:\s*PM-310/);
  await expect(modal).toContainText(/Firmware:\s*v1\.8\.4/);
  await expect(modal).toContainText(/IP Address:\s*10\.20\.2\.12/);
  await expect(modal.getByRole('heading', { name: 'Welding', exact: true })).toHaveCount(0);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_10040140_4');
});
